"""
Rutas para el módulo POS (Punto de Venta).
Incluye generación de comprobantes modernos y funcionalidades específicas de caja.
"""

from flask import Blueprint, request, send_file
from datetime import datetime
from sqlalchemy import and_
from io import BytesIO
from app import db
from app.models.venta import Venta, DetalleVenta
from app.models.cliente import Cliente
from app.models.producto import Producto, ProductoVariante, ProductoLote
from app.models.caja import CierreCaja
from app.utils.decorators import empleado_required, get_current_user
from app.utils.responses import success_response, error_response
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT, TA_JUSTIFY
import qrcode
import tempfile
import os

bp = Blueprint('pos', __name__, url_prefix='/api/pos')

@bp.route('/venta', methods=['POST'])
@empleado_required
def crear_venta_pos():
    """
    Crea una nueva venta desde el POS.
    Similar al endpoint de ventas pero optimizado para POS.
    
    Body JSON:
    {
        "id_cliente": 1,
        "metodo_pago": "efectivo",
        "referencia_pago": "AUTH-123456",
        "observaciones": "Venta rápida",
        "detalles": [...]
    }
    
    Returns:
        Venta creada con ID para generar comprobante
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Verificar que hay caja abierta
        hoy_inicio = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        caja_abierta = CierreCaja.query.filter(
            and_(
                CierreCaja.fecha_apertura >= hoy_inicio,
                CierreCaja.activo == True,
                CierreCaja.fecha_cierre == None
            )
        ).first()
        
        if not caja_abierta:
            return error_response('No hay caja abierta. Debe abrir la caja antes de registrar ventas', status=400)
        
        # Validaciones
        metodos_validos = ['efectivo', 'tarjeta', 'transferencia']
        if not data.get('metodo_pago') or data['metodo_pago'] not in metodos_validos:
            return error_response(f'Método de pago debe ser uno de: {", ".join(metodos_validos)}', status=400)
        
        if data['metodo_pago'] in ['tarjeta', 'transferencia'] and not data.get('referencia_pago'):
            return error_response(f'Se requiere número de {"autorización" if data["metodo_pago"] == "tarjeta" else "transacción"}', status=400)
        
        if data.get('id_cliente'):
            cliente = Cliente.query.get(data['id_cliente'])
            if not cliente or not cliente.activo:
                return error_response('Cliente no válido', status=400)
        
        if not data.get('detalles') or len(data['detalles']) == 0:
            return error_response('Debe agregar al menos un producto', status=400)
        
        # Calcular totales y validar
        subtotal = 0
        total_descuento = 0
        detalles_validados = []
        
        for detalle in data['detalles']:
            if not detalle.get('id_producto') or not detalle.get('cantidad') or not detalle.get('precio_unitario'):
                return error_response('Datos incompletos en los detalles', status=400)
            
            producto = Producto.query.get(detalle['id_producto'])
            if not producto or not producto.activo:
                return error_response(f'Producto con ID {detalle["id_producto"]} no válido', status=400)
            
            id_variante = detalle.get('id_variante')
            variante = None
            if producto.tiene_variantes:
                if not id_variante:
                    return error_response(f'El producto {producto.nombre_producto} requiere especificar una variante', status=400)
                variante = ProductoVariante.query.get(id_variante)
                if not variante or variante.id_producto != producto.id_producto:
                    return error_response(f'Variante no válida para el producto {producto.nombre_producto}', status=400)
            
            cantidad = int(detalle['cantidad'])
            if cantidad <= 0:
                return error_response('La cantidad debe ser mayor a 0', status=400)
            
            stock_disponible = variante.stock_actual if variante else producto.stock_actual
            if cantidad > stock_disponible:
                nombre = f"{producto.nombre_producto} ({variante.nombre_variante})" if variante else producto.nombre_producto
                return error_response(f'Stock insuficiente para {nombre}. Disponible: {stock_disponible}', status=400)
            
            precio_unitario = float(detalle['precio_unitario'])
            if precio_unitario < 0:
                return error_response('El precio no puede ser negativo', status=400)
            
            descuento = float(detalle.get('descuento', 0))
            if descuento < 0:
                return error_response('El descuento no puede ser negativo', status=400)
            
            subtotal_item = (cantidad * precio_unitario) - descuento
            if subtotal_item < 0:
                return error_response('El descuento no puede ser mayor al subtotal', status=400)
            
            subtotal += subtotal_item
            total_descuento += descuento
            
            # Obtener lotes si requiere (FIFO)
            lotes_usar = []
            if producto.requiere_lote:
                cantidad_restante = cantidad
                query_lotes = ProductoLote.query.filter(
                    ProductoLote.id_producto == producto.id_producto,
                    ProductoLote.cantidad_actual > 0,
                    ProductoLote.activo == True
                )
                if variante:
                    query_lotes = query_lotes.filter_by(id_variante=variante.id_variante)
                
                lotes_disponibles = query_lotes.order_by(ProductoLote.fecha_vencimiento.asc().nullslast()).all()
                
                for lote in lotes_disponibles:
                    if cantidad_restante <= 0:
                        break
                    cantidad_del_lote = min(cantidad_restante, lote.cantidad_actual)
                    lotes_usar.append({'lote': lote, 'cantidad': cantidad_del_lote})
                    cantidad_restante -= cantidad_del_lote
                
                if cantidad_restante > 0:
                    return error_response(f'No hay suficientes lotes disponibles para {producto.nombre_producto}', status=400)
            
            detalles_validados.append({
                'producto': producto,
                'variante': variante,
                'id_variante': id_variante,
                'cantidad': cantidad,
                'precio_unitario': precio_unitario,
                'descuento': descuento,
                'subtotal': subtotal_item,
                'lotes_usar': lotes_usar
            })
        
        # Crear venta
        numero_venta = Venta.generar_numero_venta()
        nueva_venta = Venta(
            numero_venta=numero_venta,
            id_cliente=data.get('id_cliente'),
            id_usuario=current_user.id_usuario,
            subtotal=subtotal + total_descuento,
            descuento=total_descuento,
            total_venta=subtotal,
            metodo_pago=data['metodo_pago'],
            referencia_pago=data.get('referencia_pago'),
            observaciones=data.get('observaciones'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nueva_venta)
        db.session.flush()
        
        # Crear detalles y actualizar inventario
        for detalle in detalles_validados:
            producto = detalle['producto']
            variante = detalle['variante']
            cantidad = detalle['cantidad']
            
            if detalle['lotes_usar']:
                for lote_info in detalle['lotes_usar']:
                    lote = lote_info['lote']
                    cantidad_lote = lote_info['cantidad']
                    subtotal_proporcional = (cantidad_lote / cantidad) * detalle['subtotal']
                    
                    detalle_venta = DetalleVenta(
                        id_venta=nueva_venta.id_venta,
                        id_producto=producto.id_producto,
                        id_variante=detalle['id_variante'],
                        id_lote=lote.id_lote,
                        cantidad=cantidad_lote,
                        precio_unitario=detalle['precio_unitario'],
                        descuento=detalle['descuento'] * (cantidad_lote / cantidad),
                        subtotal=subtotal_proporcional,
                        usuario_creacion=current_user.nombre_usuario
                    )
                    db.session.add(detalle_venta)
                    lote.cantidad_actual -= cantidad_lote
            else:
                detalle_venta = DetalleVenta(
                    id_venta=nueva_venta.id_venta,
                    id_producto=producto.id_producto,
                    id_variante=detalle['id_variante'],
                    id_lote=None,
                    cantidad=cantidad,
                    precio_unitario=detalle['precio_unitario'],
                    descuento=detalle['descuento'],
                    subtotal=detalle['subtotal'],
                    usuario_creacion=current_user.nombre_usuario
                )
                db.session.add(detalle_venta)
            
            if variante:
                variante.stock_actual -= cantidad
            else:
                producto.stock_actual -= cantidad
        
        db.session.commit()
        
        # Recargar con relaciones
        venta_creada = Venta.query.options(
            db.joinedload(Venta.usuario),
            db.joinedload(Venta.cliente),
            db.joinedload(Venta.detalles).joinedload(DetalleVenta.producto)
        ).get(nueva_venta.id_venta)
        
        return success_response(
            data=venta_creada.to_dict(include_detalles=True),
            message='Venta registrada exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error en POS al crear venta: {e}")
        import traceback
        traceback.print_exc()
        return error_response('Error al registrar venta', error=str(e), status=500)


@bp.route('/comprobante/<int:id_venta>', methods=['GET'])
@empleado_required
def generar_comprobante(id_venta):
    """
    Genera un comprobante PDF moderno para una venta.
    Diseño profesional con marca ShopSys.
    """
    try:
        # Obtener venta con detalles
        venta = Venta.query.options(
            db.joinedload(Venta.usuario),
            db.joinedload(Venta.cliente),
            db.joinedload(Venta.detalles).joinedload(DetalleVenta.producto),
            db.joinedload(Venta.detalles).joinedload(DetalleVenta.variante)
        ).get(id_venta)
        
        if not venta:
            return error_response('Venta no encontrada', status=404)
        
        # Crear PDF con diseño moderno
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.3*inch, bottomMargin=0.5*inch)
        story = []
        styles = getSampleStyleSheet()
        
        # ==========================================
        # COLORES CORPORATIVOS SHOPSYS
        # ==========================================
        COLOR_NARANJA = colors.HexColor('#FF9B09')
        COLOR_VERDE = colors.HexColor('#22C55E')
        COLOR_GRIS_OSCURO = colors.HexColor('#1f2937')
        COLOR_GRIS_CLARO = colors.HexColor('#f3f4f6')
        COLOR_TEXTO = colors.HexColor('#374151')
        
        # ==========================================
        # ESTILOS PERSONALIZADOS
        # ==========================================
        
        # Estilo para marca ShopSys
        style_marca = ParagraphStyle(
            'Marca',
            parent=styles['Title'],
            fontSize=24,  # Reducido de 28 a 24
            textColor=COLOR_GRIS_OSCURO,
            fontName='Helvetica-Bold',
            alignment=TA_LEFT,
            spaceAfter=4
        )
        
        style_slogan = ParagraphStyle(
            'Slogan',
            fontSize=10,
            textColor=COLOR_TEXTO,
            fontName='Helvetica',
            alignment=TA_LEFT,
            spaceAfter=0  # Sin espacio adicional abajo
        )
        
        style_titulo_comprobante = ParagraphStyle(
            'TituloComprobante',
            fontSize=16,  # Reducido de 20 a 16
            textColor=COLOR_GRIS_OSCURO,
            fontName='Helvetica-Bold',
            alignment=TA_RIGHT,
            spaceAfter=4
        )
        
        style_numero = ParagraphStyle(
            'Numero',
            fontSize=12,  # Reducido de 14 a 12
            textColor=COLOR_NARANJA,
            fontName='Helvetica-Bold',
            alignment=TA_RIGHT,
            spaceAfter=0  # Sin espacio adicional abajo
        )
        
        style_seccion = ParagraphStyle(
            'Seccion',
            fontSize=11,
            textColor=COLOR_NARANJA,
            fontName='Helvetica-Bold',
            spaceAfter=8,
            spaceBefore=12
        )
        
        style_info = ParagraphStyle(
            'Info',
            fontSize=10,
            textColor=COLOR_TEXTO,
            fontName='Helvetica',
            leading=14,
            spaceAfter=3
        )
        
        style_footer = ParagraphStyle(
            'Footer',
            fontSize=9,
            textColor=COLOR_TEXTO,
            fontName='Helvetica',
            alignment=TA_CENTER,
            leading=12
        )
        
        style_terminos = ParagraphStyle(
            'Terminos',
            fontSize=8,
            textColor=colors.grey,
            fontName='Helvetica',
            alignment=TA_JUSTIFY,
            leading=10
        )
        
        # ==========================================
        # HEADER: Logo + Título
        # ==========================================
        header_data = [
            [
                Paragraph('<b>ShopSys</b>', style_marca),
                Paragraph('<b>COMPROBANTE DE VENTA</b>', style_titulo_comprobante)
            ],
            [
                Paragraph('Sistema de Gestión Comercial', style_slogan),
                Paragraph(f'N° <font color="#FF9B09">{venta.numero_venta}</font>', style_numero)
            ]
        ]
        
        header_table = Table(header_data, colWidths=[3.5*inch, 3*inch])
        header_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('ALIGN', (0, 0), (0, -1), 'LEFT'),
            ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),  # Más espacio abajo del header
        ]))
        story.append(header_table)
        
        # Línea separadora naranja
        line = Table([['']], colWidths=[6.5*inch], rowHeights=[3])
        line.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_NARANJA),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ]))
        story.append(line)
        story.append(Spacer(1, 0.15*inch))
        
        # ==========================================
        # INFORMACIÓN DE CONTACTO Y DATOS
        # ==========================================
        
        # Información en dos columnas
        info_izquierda = [
            f'<b>INFORMACIÓN DE LA EMPRESA</b>',
            f'Dirección: 5ta Avenida 12-34, Zona 10',
            f'Guatemala, Guatemala',
            f'Teléfono: (502) 2345-6789',
            f'Email: ventas@shopsys.com'
        ]
        
        info_derecha = [
            f'<b>DATOS DE LA VENTA</b>',
            f'Fecha: {venta.fecha_venta.strftime("%d/%m/%Y %H:%M")}',
            f'Atendido por: {venta.usuario.nombres} {venta.usuario.apellidos}',
            f'Método de Pago: <font color="#22C55E"><b>{venta.metodo_pago.upper()}</b></font>',
            f'Referencia: {venta.referencia_pago or "N/A"}'
        ]
        
        info_tabla_data = [
            [
                Paragraph('<br/>'.join(info_izquierda), style_info),
                Paragraph('<br/>'.join(info_derecha), style_info)
            ]
        ]
        
        info_tabla = Table(info_tabla_data, colWidths=[3.25*inch, 3.25*inch])
        info_tabla.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_GRIS_CLARO),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#e5e7eb')),
            ('LEFTPADDING', (0, 0), (-1, -1), 12),
            ('RIGHTPADDING', (0, 0), (-1, -1), 12),
            ('TOPPADDING', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ]))
        story.append(info_tabla)
        
        story.append(Spacer(1, 0.15*inch))
        
        # ==========================================
        # CLIENTE
        # ==========================================
        story.append(Paragraph('CLIENTE', style_seccion))
        
        cliente_nombre = venta.cliente.nombre_completo if venta.cliente else 'CONSUMIDOR FINAL'
        cliente_nit = venta.cliente.nit if venta.cliente and venta.cliente.nit else 'C/F'
        
        cliente_data = [[
            Paragraph(f'<b>Nombre:</b> {cliente_nombre}', style_info),
            Paragraph(f'<b>NIT:</b> {cliente_nit}', style_info)
        ]]
        
        cliente_tabla = Table(cliente_data, colWidths=[4*inch, 2.5*inch])
        cliente_tabla.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 10),
            ('RIGHTPADDING', (0, 0), (-1, -1), 10),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#e5e7eb')),
        ]))
        story.append(cliente_tabla)
        
        story.append(Spacer(1, 0.2*inch))
        
        # ==========================================
        # DETALLE DE PRODUCTOS
        # ==========================================
        story.append(Paragraph('DETALLE DE PRODUCTOS', style_seccion))
        
        # Tabla de productos con zebra striping
        detalle_data = [['#', 'PRODUCTO', 'CANT.', 'PRECIO UNIT.', 'DESC.', 'TOTAL']]
        
        for idx, detalle in enumerate(venta.detalles, 1):
            nombre_producto = detalle.producto.nombre_producto
            if detalle.variante:
                nombre_producto += f" - {detalle.variante.nombre_variante}"
            
            detalle_data.append([
                str(idx),
                nombre_producto[:35],
                str(detalle.cantidad),
                f"Q{float(detalle.precio_unitario):,.2f}",
                f"Q{float(detalle.descuento):,.2f}" if float(detalle.descuento) > 0 else '-',
                f"Q{float(detalle.subtotal):,.2f}"
            ])
        
        detalle_tabla = Table(detalle_data, colWidths=[0.4*inch, 2.6*inch, 0.6*inch, 1*inch, 0.9*inch, 1*inch])
        
        # Aplicar zebra striping
        table_style = [
            # Header
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_GRIS_OSCURO),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
            
            # Body
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('ALIGN', (0, 1), (0, -1), 'CENTER'),  # Número
            ('ALIGN', (1, 1), (1, -1), 'LEFT'),    # Producto
            ('ALIGN', (2, 1), (-1, -1), 'CENTER'), # Resto
            
            # Padding
            ('LEFTPADDING', (0, 0), (-1, -1), 8),
            ('RIGHTPADDING', (0, 0), (-1, -1), 8),
            ('TOPPADDING', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
            
            # Bordes
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e5e7eb')),
            ('BOX', (0, 0), (-1, -1), 1, COLOR_GRIS_OSCURO),
        ]
        
        # Zebra striping - filas alternadas
        for i in range(1, len(detalle_data)):
            if i % 2 == 0:
                table_style.append(('BACKGROUND', (0, i), (-1, i), COLOR_GRIS_CLARO))
        
        detalle_tabla.setStyle(TableStyle(table_style))
        story.append(detalle_tabla)
        
        story.append(Spacer(1, 0.2*inch))
        
        # ==========================================
        # TOTALES
        # ==========================================
        totales_data = [
            ['Subtotal:', f"Q{float(venta.subtotal):,.2f}"],
            ['Descuento:', f"- Q{float(venta.descuento):,.2f}"],
        ]
        
        totales_tabla = Table(totales_data, colWidths=[5*inch, 1.5*inch])
        totales_tabla.setStyle(TableStyle([
            ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
            ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 11),
            ('TEXTCOLOR', (0, 0), (-1, -1), COLOR_TEXTO),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(totales_tabla)
        
        # Total final con fondo
        total_data = [['TOTAL A PAGAR:', f"Q{float(venta.total_venta):,.2f}"]]
        
        total_tabla = Table(total_data, colWidths=[5*inch, 1.5*inch])
        total_tabla.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_NARANJA),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.white),
            ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
            ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 14),
            ('LEFTPADDING', (0, 0), (-1, -1), 12),
            ('RIGHTPADDING', (0, 0), (-1, -1), 12),
            ('TOPPADDING', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
            ('BOX', (0, 0), (-1, -1), 2, COLOR_GRIS_OSCURO),
        ]))
        story.append(total_tabla)
        
        story.append(Spacer(1, 0.25*inch))
        
        # ==========================================
        # CÓDIGO QR + OBSERVACIONES
        # ==========================================
        
        # Generar QR
        qr = qrcode.QRCode(version=1, box_size=3, border=1)
        qr_data = f"SHOPSYS-{venta.numero_venta}-Q{float(venta.total_venta):.2f}"
        qr.add_data(qr_data)
        qr.make(fit=True)
        
        # PIL necesita formato #RRGGBB, no hexval()
        qr_img = qr.make_image(fill_color="#1f2937", back_color="white")
        
        # Guardar QR temporalmente
        qr_temp = tempfile.NamedTemporaryFile(delete=False, suffix='.png')
        qr_img.save(qr_temp.name)
        qr_temp.close()
        
        qr_image = Image(qr_temp.name, width=1.2*inch, height=1.2*inch)
        
        # Tabla con QR y observaciones/info
        obs_text = venta.observaciones if venta.observaciones else "Ninguna"
        
        qr_obs_data = [[
            qr_image,
            Paragraph(
                f'<b>Observaciones:</b><br/>{obs_text}<br/><br/>'
                f'<font color="#9ca3af" size="8">Escanea el código QR para validar este comprobante</font>',
                style_info
            )
        ]]
        
        qr_obs_tabla = Table(qr_obs_data, colWidths=[1.5*inch, 5*inch])
        qr_obs_tabla.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('ALIGN', (0, 0), (0, -1), 'CENTER'),
            ('LEFTPADDING', (0, 0), (-1, -1), 10),
            ('RIGHTPADDING', (0, 0), (-1, -1), 10),
            ('TOPPADDING', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ]))
        story.append(qr_obs_tabla)
        
        story.append(Spacer(1, 0.2*inch))
        
        # ==========================================
        # TÉRMINOS Y CONDICIONES
        # ==========================================
        story.append(Paragraph('TÉRMINOS Y CONDICIONES', style_seccion))
        
        terminos_text = (
            "Este comprobante es válido por 30 días calendario. Conserve este documento para cualquier "
            "reclamo o garantía. Los cambios y devoluciones se aceptan únicamente dentro de los primeros "
            "7 días con el producto sin uso y presentando este comprobante original."
        )
        story.append(Paragraph(terminos_text, style_terminos))
        
        story.append(Spacer(1, 0.15*inch))
        
        story.append(Paragraph('POLÍTICAS DE DEVOLUCIÓN', style_seccion))
        
        politicas_text = (
            "• El producto debe estar en perfectas condiciones, sin uso y con empaque original. "
            "• Se requiere presentar este comprobante de venta. "
            "• Las devoluciones aplican solo en compras realizadas con efectivo o transferencia. "
            "• Productos en promoción o rebajados no aplican para devolución. "
            "• Para más información, comuníquese a ventas@shopsys.com o al (502) 2345-6789."
        )
        story.append(Paragraph(politicas_text, style_terminos))
        
        story.append(Spacer(1, 0.3*inch))
        
        # ==========================================
        # FOOTER - MENSAJE DE AGRADECIMIENTO
        # ==========================================
        
        # Barra de color verde
        footer_line = Table([['']], colWidths=[6.5*inch], rowHeights=[8])
        footer_line.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), COLOR_VERDE),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ]))
        story.append(footer_line)
        
        story.append(Spacer(1, 0.15*inch))
        
        # Mensaje de agradecimiento
        agradecimiento = Paragraph(
            '<b>¡Gracias por su compra en ShopSys!</b><br/>'
            'Su confianza es nuestro mayor compromiso',
            style_footer
        )
        story.append(agradecimiento)
        
        story.append(Spacer(1, 0.1*inch))
        
        # Info de generación
        fecha_generacion = datetime.now().strftime('%d/%m/%Y %H:%M')
        info_generacion = Paragraph(
            f'<font color="#9ca3af" size="7">Documento generado electrónicamente el {fecha_generacion}</font>',
            style_footer
        )
        story.append(info_generacion)
        
        # ==========================================
        # CONSTRUIR PDF
        # ==========================================
        doc.build(story)
        
        # Limpiar archivo temporal del QR
        try:
            os.unlink(qr_temp.name)
        except:
            pass
        
        buffer.seek(0)
        filename = f"comprobante_shopsys_{venta.numero_venta}.pdf"
        
        return send_file(
            buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        print(f"❌ Error al generar comprobante: {e}")
        import traceback
        traceback.print_exc()
        return error_response('Error al generar comprobante', error=str(e), status=500)


@bp.route('/ultima-venta', methods=['GET'])
@empleado_required
def obtener_ultima_venta():
    """
    Obtiene la última venta del usuario actual.
    Útil para reimprimir comprobante.
    """
    try:
        current_user = get_current_user()
        
        ultima_venta = Venta.query.filter_by(
            id_usuario=current_user.id_usuario,
            activo=True
        ).order_by(Venta.fecha_venta.desc()).first()
        
        if not ultima_venta:
            return error_response('No hay ventas registradas', status=404)
        
        return success_response(
            data=ultima_venta.to_dict(include_detalles=True),
            message='Última venta encontrada'
        )
        
    except Exception as e:
        return error_response('Error al obtener última venta', error=str(e), status=500)


@bp.route('/productos-rapidos', methods=['GET'])
@empleado_required
def productos_rapidos():
    """
    Obtiene los productos más vendidos para acceso rápido en POS.
    """
    try:
        from sqlalchemy import func
        from sqlalchemy.orm import joinedload
        
        # Obtener IDs de productos más vendidos
        subquery = db.session.query(
            DetalleVenta.id_producto,
            func.count(DetalleVenta.id_detalle_venta).label('veces_vendido')
        ).group_by(
            DetalleVenta.id_producto
        ).order_by(
            func.count(DetalleVenta.id_detalle_venta).desc()
        ).limit(20).subquery()
        
        # Obtener productos completos CON sus categorías cargadas
        productos_top = db.session.query(Producto).options(
            joinedload(Producto.categoria)
        ).join(
            subquery,
            Producto.id_producto == subquery.c.id_producto
        ).filter(
            Producto.activo == True
        ).order_by(
            subquery.c.veces_vendido.desc()
        ).all()
        
        # Si no hay productos vendidos, obtener los primeros 20 productos activos
        if not productos_top:
            productos_top = Producto.query.options(
                joinedload(Producto.categoria)
            ).filter_by(activo=True).limit(20).all()
        
        productos = [p.to_dict() for p in productos_top]
        
        return success_response(
            data=productos,
            message=f'{len(productos)} productos encontrados'
        )
        
    except Exception as e:
        print(f"❌ Error al obtener productos rápidos: {e}")
        import traceback
        traceback.print_exc()
        return error_response('Error al obtener productos rápidos', error=str(e), status=500)


@bp.route('/cliente-rapido', methods=['POST'])
@empleado_required
def crear_cliente_rapido():
    """
    Crea un cliente rápido desde el POS con datos mínimos.
    
    Body JSON:
    {
        "nombres": "Juan",
        "apellidos": "Pérez",
        "nit": "CF" (opcional),
        "telefono": "12345678" (opcional)
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar datos requeridos
        if not data.get('nombres') or not data.get('apellidos'):
            return error_response('Nombres y apellidos son requeridos', status=400)
        
        # Generar código
        codigo = Cliente.generar_codigo()
        
        # Crear cliente
        nuevo_cliente = Cliente(
            codigo_cliente=codigo,
            nombres=data['nombres'].strip(),
            apellidos=data['apellidos'].strip(),
            nit=data.get('nit', 'CF').strip() if data.get('nit') else 'CF',
            telefono=data.get('telefono', '').strip() if data.get('telefono') else None,
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_cliente)
        db.session.commit()
        
        return success_response(
            data=nuevo_cliente.to_dict(),
            message='Cliente creado exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error al crear cliente rápido: {e}")
        import traceback
        traceback.print_exc()
        return error_response('Error al crear cliente', error=str(e), status=500)
    

@bp.route('/buscar-productos', methods=['GET'])
@empleado_required
def buscar_productos_pos():
    """
    Busca productos para el POS en tiempo real.
    Optimizado para búsqueda rápida con stock disponible.
    
    Query params:
    - q: término de búsqueda (mínimo 1 carácter)
    
    Returns:
        Máximo 10 productos con stock disponible
    """
    try:
        termino = request.args.get('q', '').strip()
        
        if not termino:
            return success_response(data=[], message='Ingrese un término de búsqueda')
        
        # Buscar productos activos con stock
        productos = Producto.query.filter(
            Producto.activo == True,
            Producto.stock_actual > 0,
            db.or_(
                Producto.nombre_producto.like(f'%{termino}%'),
                Producto.codigo_producto.like(f'%{termino}%')
            )
        ).order_by(Producto.nombre_producto).limit(10).all()
        
        return success_response(
            data=[p.to_dict() for p in productos],
            message=f'{len(productos)} productos encontrados'
        )
        
    except Exception as e:
        print(f"❌ Error al buscar productos: {e}")
        import traceback
        traceback.print_exc()
        return error_response('Error al buscar productos', error=str(e), status=500)