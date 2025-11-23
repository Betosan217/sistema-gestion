"""
Rutas para generación de reportes en PDF con análisis IA.
"""

from flask import Blueprint, request, send_file
from datetime import datetime, timedelta
from sqlalchemy import and_, func
from app import db
from app.models.venta import Venta, DetalleVenta
from app.models.compra import Compra, DetalleCompra
from app.models.producto import Producto, ProductoLote
from app.models.cliente import Cliente
from app.models.proveedor import Proveedor
from app.models.empleado import Empleado
from app.models.caja import CierreCaja
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import error_response
from app.utils.pdf_generator import PDFGenerator
from reportlab.lib.units import inch
from app.utils.ai_analyzer import AIAnalyzer


bp = Blueprint('reportes', __name__, url_prefix='/api/reportes')

@bp.route('/ventas-dia', methods=['GET'])
@empleado_required
def reporte_ventas_dia():
    """Genera reporte PDF de ventas del día con análisis IA"""
    try:
        current_user = get_current_user()
        
        # Obtener fecha
        fecha_str = request.args.get('fecha')
        if fecha_str:
            try:
                fecha = datetime.strptime(fecha_str, '%Y-%m-%d').date()
            except ValueError:
                return error_response('Formato de fecha inválido', status=400)
        else:
            fecha = datetime.now().date()
        
        # Rango del día
        fecha_inicio = datetime.combine(fecha, datetime.min.time())
        fecha_fin = datetime.combine(fecha, datetime.max.time())
        
        # Query de ventas
        query = Venta.query.filter(
            and_(
                Venta.fecha_venta >= fecha_inicio,
                Venta.fecha_venta <= fecha_fin,
                Venta.activo == True
            )
        )
        
        # Filtrar por usuario si se especifica
        id_usuario = request.args.get('id_usuario', type=int)
        if id_usuario:
            if current_user.id_rol != 1:
                return error_response('No tiene permisos', status=403)
            query = query.filter_by(id_usuario=id_usuario)
        else:
            if current_user.id_rol != 1:
                query = query.filter_by(id_usuario=current_user.id_usuario)
        
        ventas = query.order_by(Venta.fecha_venta).all()
        
        # Crear PDF
        pdf = PDFGenerator(f"Reporte de Ventas del Día")
        pdf.add_header(subtitle=f"Fecha: {fecha.strftime('%d/%m/%Y')}")
        
        if not ventas:
            pdf.add_paragraph("<b>No se encontraron ventas para este día.</b>")
        else:
            # ====== ANÁLISIS CON IA ======
            try:
                ai_analyzer = AIAnalyzer()
                ventas_data = []
                for venta in ventas:
                    cliente_nombre = 'Público General'
                    if venta.cliente:
                        cliente_nombre = f"{venta.cliente.nombres} {venta.cliente.apellidos}"
                    
                    ventas_data.append({
                        'hora': venta.fecha_venta.strftime('%H:%M'),
                        'total': float(venta.total_venta),
                        'metodo_pago': venta.metodo_pago,
                        'cliente': cliente_nombre
                    })
                
                analisis_ia = ai_analyzer.analizar_ventas(ventas_data, fecha.strftime('%d/%m/%Y'))
                pdf.add_ai_analysis_section(analisis_ia)
                pdf.add_spacer()
            except Exception as e:
                print(f"Error análisis IA: {str(e)}")
            
            # Gráfica ventas por hora
            try:
                ventas_por_hora = {}
                for venta in ventas:
                    hora = venta.fecha_venta.strftime('%H:00')
                    ventas_por_hora[hora] = ventas_por_hora.get(hora, 0) + float(venta.total_venta)
                
                if ventas_por_hora:
                    horas = sorted(ventas_por_hora.keys())
                    valores = [ventas_por_hora[h] for h in horas]
                    pdf.add_chart('bar', {'labels': horas, 'values': valores}, 'Ventas por Hora del Día')
            except Exception as e:
                print(f"Error gráfica horas: {str(e)}")
            
            # Tabla de ventas
            data = [['No. Venta', 'Hora', 'Cliente', 'Método Pago', 'Total']]
            for venta in ventas:
                cliente_nombre = f"{venta.cliente.nombres} {venta.cliente.apellidos}" if venta.cliente else "Público General"
                data.append([
                    venta.numero_venta,
                    venta.fecha_venta.strftime('%H:%M'),
                    cliente_nombre[:20],
                    venta.metodo_pago.title(),
                    f"Q{float(venta.total_venta):,.2f}"
                ])
            
            pdf.add_table(data, col_widths=[2*inch, 0.8*inch, 1.5*inch, 1.2*inch, 1*inch])
            
            # Gráfica métodos de pago
            try:
                metodos = {}
                for venta in ventas:
                    metodos[venta.metodo_pago] = metodos.get(venta.metodo_pago, 0) + float(venta.total_venta)
                
                if metodos:
                    pdf.add_chart('pie', {'labels': list(metodos.keys()), 'values': list(metodos.values())}, 'Distribución por Método de Pago')
            except Exception as e:
                print(f"Error gráfica métodos: {str(e)}")
            
            # Resumen
            pdf.add_spacer()
            total_ventas = sum(float(v.total_venta) for v in ventas)
            pdf.add_summary_box([
                ('Total de Ventas:', len(ventas)),
                ('MONTO TOTAL:', total_ventas)
            ])
        
        buffer = pdf.get_pdf()
        filename = f"ventas_{fecha.strftime('%Y%m%d')}.pdf"
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=filename)
        
    except Exception as e:
        import traceback
        print(f"Error: {traceback.format_exc()}")
        return error_response('Error al generar reporte', error=str(e), status=500)

@bp.route('/compras-periodo', methods=['GET'])
@empleado_required
def reporte_compras_periodo():
    """Genera reporte PDF de compras con análisis IA"""
    try:
        fecha_desde_str = request.args.get('fecha_desde')
        fecha_hasta_str = request.args.get('fecha_hasta')
        
        if not fecha_desde_str or not fecha_hasta_str:
            return error_response('Se requieren fecha_desde y fecha_hasta', status=400)
        
        try:
            fecha_desde = datetime.strptime(fecha_desde_str, '%Y-%m-%d')
            fecha_hasta = datetime.strptime(fecha_hasta_str, '%Y-%m-%d')
            fecha_hasta = fecha_hasta.replace(hour=23, minute=59, second=59)
        except ValueError:
            return error_response('Formato de fecha inválido', status=400)
        
        # Query de compras
        compras = Compra.query.filter(
            and_(
                Compra.fecha_compra >= fecha_desde,
                Compra.fecha_compra <= fecha_hasta,
                Compra.activo == True
            )
        ).order_by(Compra.fecha_compra).all()
        
        # Crear PDF
        pdf = PDFGenerator("Reporte de Compras por Periodo")
        pdf.add_header(subtitle=f"Periodo: {fecha_desde.strftime('%d/%m/%Y')} - {fecha_hasta.strftime('%d/%m/%Y')}")
        
        if not compras:
            pdf.add_paragraph("<b>No se encontraron compras en este periodo.</b>")
        else:
            # ====== ANÁLISIS CON IA ======
            try:
                ai_analyzer = AIAnalyzer()
                compras_data = []
                for compra in compras:
                    compras_data.append({
                        'fecha': compra.fecha_compra.strftime('%d/%m/%Y'),
                        'total': float(compra.total_compra),
                        'proveedor': compra.proveedor.nombre_empresa
                    })
                
                analisis_ia = ai_analyzer.analizar_compras(
                    compras_data,
                    fecha_desde.strftime('%d/%m/%Y'),
                    fecha_hasta.strftime('%d/%m/%Y')
                )
                pdf.add_ai_analysis_section(analisis_ia)
                pdf.add_spacer()
            except Exception as e:
                print(f"Error análisis IA: {str(e)}")
            
            # Gráfica por proveedor
            try:
                proveedores_totales = {}
                for compra in compras:
                    prov = compra.proveedor.nombre_empresa
                    proveedores_totales[prov] = proveedores_totales.get(prov, 0) + float(compra.total_compra)
                
                if proveedores_totales:
                    top_proveedores = sorted(proveedores_totales.items(), key=lambda x: x[1], reverse=True)[:10]
                    pdf.add_chart('bar', 
                        {'labels': [p[0][:20] for p in top_proveedores], 
                         'values': [p[1] for p in top_proveedores]},
                        'Top 10 Proveedores por Monto')
            except Exception as e:
                print(f"Error gráfica: {str(e)}")
            
            # Tabla de compras
            data = [['No. Compra', 'Fecha', 'Proveedor', 'Total']]
            for compra in compras:
                data.append([
                    compra.numero_compra,
                    compra.fecha_compra.strftime('%d/%m/%Y'),
                    compra.proveedor.nombre_empresa[:30],
                    f"Q{float(compra.total_compra):,.2f}"
                ])
            
            pdf.add_table(data, col_widths=[2*inch, 1.2*inch, 2.5*inch, 1.3*inch])
            
            # Totales
            pdf.add_spacer()
            total_compras = sum(float(c.total_compra) for c in compras)
            pdf.add_summary_box([
                ('Total de Compras:', len(compras)),
                ('MONTO TOTAL:', total_compras)
            ])
        
        buffer = pdf.get_pdf()
        filename = f"compras_{fecha_desde.strftime('%Y%m%d')}_{fecha_hasta.strftime('%Y%m%d')}.pdf"
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=filename)
        
    except Exception as e:
        return error_response('Error al generar reporte', error=str(e), status=500)

@bp.route('/productos-existencias', methods=['GET'])
@empleado_required
def reporte_productos_existencias():
    """Genera reporte PDF de productos con análisis IA"""
    try:
        # Obtener productos activos
        productos = Producto.query.filter_by(activo=True).order_by(Producto.nombre_producto).all()
        
        # Productos con stock bajo
        productos_bajo_stock = [p for p in productos if p.stock_actual <= p.stock_minimo]
        
        # Productos próximos a vencer
        fecha_limite = datetime.now().date() + timedelta(days=30)
        lotes_proximos = ProductoLote.query.filter(
            and_(
                ProductoLote.fecha_vencimiento <= fecha_limite,
                ProductoLote.fecha_vencimiento >= datetime.now().date(),
                ProductoLote.cantidad_actual > 0,
                ProductoLote.activo == True
            )
        ).order_by(ProductoLote.fecha_vencimiento).all()
        
        # Crear PDF
        pdf = PDFGenerator("Reporte de Productos y Existencias")
        pdf.add_header()
        
        if not productos:
            pdf.add_paragraph("<b>No hay productos registrados.</b>")
        else:
            # ====== ANÁLISIS CON IA ======
            try:
                ai_analyzer = AIAnalyzer()
                valor_total = sum(float(p.precio_venta) * p.stock_actual for p in productos)
                
                productos_data = []
                for p in productos:
                    productos_data.append({
                        'nombre': p.nombre_producto,
                        'categoria': p.categoria.nombre_categoria,
                        'stock_actual': p.stock_actual,
                        'stock_minimo': p.stock_minimo
                    })
                
                analisis_ia = ai_analyzer.analizar_inventario(
                    productos_data,
                    len(productos_bajo_stock),
                    len(lotes_proximos),
                    valor_total,
                    len(productos)
                )
                pdf.add_ai_analysis_section(analisis_ia)
                pdf.add_spacer()
            except Exception as e:
                print(f"Error análisis IA: {str(e)}")
            
            # Gráfica de categorías
            try:
                categorias_stock = {}
                for p in productos:
                    cat = p.categoria.nombre_categoria
                    categorias_stock[cat] = categorias_stock.get(cat, 0) + p.stock_actual
                
                if categorias_stock:
                    pdf.add_chart('pie', 
                        {'labels': list(categorias_stock.keys()), 
                         'values': list(categorias_stock.values())},
                        'Distribución de Stock por Categoría')
            except Exception as e:
                print(f"Error gráfica: {str(e)}")
            
            # Tabla inventario
            data = [['Código', 'Producto', 'Categoría', 'Stock', 'P. Venta']]
            for producto in productos:
                estado = "⚠️" if producto.stock_actual <= producto.stock_minimo else ""
                data.append([
                    producto.codigo_producto,
                    (producto.nombre_producto[:25] + estado),
                    producto.categoria.nombre_categoria[:15],
                    str(producto.stock_actual),
                    f"Q{float(producto.precio_venta):,.2f}"
                ])
            
            pdf.add_table(data, col_widths=[1.3*inch, 2.2*inch, 1.2*inch, 0.8*inch, 1*inch])
            
            # Alertas
            if productos_bajo_stock:
                pdf.add_spacer()
                pdf.add_paragraph("<b>⚠️ ALERTAS - STOCK BAJO</b>", 'CustomHeading')
                
                data_bajo = [['Producto', 'Stock Actual', 'Stock Mínimo', 'Diferencia']]
                for producto in productos_bajo_stock:
                    diferencia = producto.stock_minimo - producto.stock_actual
                    data_bajo.append([
                        producto.nombre_producto[:30],
                        str(producto.stock_actual),
                        str(producto.stock_minimo),
                        str(diferencia)
                    ])
                
                pdf.add_table(data_bajo, col_widths=[3*inch, 1.2*inch, 1.2*inch, 1.1*inch], style='colored')
            
            # Resumen
            pdf.add_spacer()
            valor_inventario = sum(float(p.precio_venta) * p.stock_actual for p in productos)
            pdf.add_summary_box([
                ('Total de Productos:', len(productos)),
                ('Productos con Stock Bajo:', len(productos_bajo_stock)),
                ('Lotes Próximos a Vencer:', len(lotes_proximos)),
                ('VALOR TOTAL INVENTARIO:', valor_inventario)
            ])
        
        buffer = pdf.get_pdf()
        filename = f"productos_existencias_{datetime.now().strftime('%Y%m%d')}.pdf"
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=filename)
        
    except Exception as e:
        return error_response('Error al generar reporte', error=str(e), status=500)

@bp.route('/cartera-clientes', methods=['GET'])
@empleado_required
def reporte_cartera_clientes():
    """Genera reporte PDF de cartera de clientes con análisis IA"""
    try:
        clientes = Cliente.query.filter_by(activo=True).order_by(Cliente.nombres).all()
        
        # Crear PDF
        pdf = PDFGenerator("Cartera de Clientes")
        pdf.add_header()
        
        if not clientes:
            pdf.add_paragraph("<b>No hay clientes registrados.</b>")
        else:
            # ====== ANÁLISIS CON IA ======
            try:
                ai_analyzer = AIAnalyzer()
                clientes_data = []
                for c in clientes:
                    clientes_data.append({
                        'nombre': f"{c.nombres} {c.apellidos}",
                        'email': c.email,
                        'telefono': c.telefono,
                        'nit': c.nit
                    })
                
                analisis_ia = ai_analyzer.analizar_cartera_clientes(clientes_data)
                pdf.add_ai_analysis_section(analisis_ia)
                pdf.add_spacer()
            except Exception as e:
                print(f"Error análisis IA: {str(e)}")
            
            # Tabla de clientes
            data = [['Código', 'Nombre Completo', 'NIT', 'Teléfono', 'Email']]
            for cliente in clientes:
                nombre_completo = f"{cliente.nombres} {cliente.apellidos}"
                data.append([
                    cliente.codigo_cliente,
                    nombre_completo[:25],
                    cliente.nit or 'N/A',
                    cliente.telefono or 'N/A',
                    (cliente.email[:20] if cliente.email else 'N/A')
                ])
            
            pdf.add_table(data, col_widths=[1*inch, 2*inch, 1.2*inch, 1.2*inch, 1.6*inch])
            
            # Resumen
            pdf.add_spacer()
            pdf.add_summary_box([
                ('Total de Clientes Activos:', len(clientes))
            ])
        
        buffer = pdf.get_pdf()
        filename = f"cartera_clientes_{datetime.now().strftime('%Y%m%d')}.pdf"
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=filename)
        
    except Exception as e:
        return error_response('Error al generar reporte', error=str(e), status=500)

@bp.route('/cartera-proveedores', methods=['GET'])
@empleado_required
def reporte_cartera_proveedores():
    """Genera reporte PDF de cartera de proveedores con análisis IA"""
    try:
        proveedores = Proveedor.query.filter_by(activo=True).order_by(Proveedor.nombre_empresa).all()
        
        # Crear PDF
        pdf = PDFGenerator("Cartera de Proveedores")
        pdf.add_header()
        
        if not proveedores:
            pdf.add_paragraph("<b>No hay proveedores registrados.</b>")
        else:
            # ====== ANÁLISIS CON IA ======
            try:
                ai_analyzer = AIAnalyzer()
                proveedores_data = []
                for p in proveedores:
                    proveedores_data.append({
                        'empresa': p.nombre_empresa,
                        'email': p.email,
                        'telefono': p.telefono,
                        'nombre_contacto': p.nombre_contacto
                    })
                
                analisis_ia = ai_analyzer.analizar_cartera_proveedores(proveedores_data)
                pdf.add_ai_analysis_section(analisis_ia)
                pdf.add_spacer()
            except Exception as e:
                print(f"Error análisis IA: {str(e)}")
            
            # Tabla de proveedores
            data = [['Código', 'Empresa', 'Contacto', 'Teléfono', 'Email']]
            for proveedor in proveedores:
                data.append([
                    proveedor.codigo_proveedor,
                    proveedor.nombre_empresa[:25],
                    (proveedor.nombre_contacto[:20] if proveedor.nombre_contacto else 'N/A'),
                    proveedor.telefono or 'N/A',
                    (proveedor.email[:18] if proveedor.email else 'N/A')
                ])
            
            pdf.add_table(data, col_widths=[1*inch, 2*inch, 1.5*inch, 1.2*inch, 1.3*inch])
            
            # Resumen
            pdf.add_spacer()
            pdf.add_summary_box([
                ('Total de Proveedores Activos:', len(proveedores))
            ])
        
        buffer = pdf.get_pdf()
        filename = f"cartera_proveedores_{datetime.now().strftime('%Y%m%d')}.pdf"
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=filename)
        
    except Exception as e:
        return error_response('Error al generar reporte', error=str(e), status=500)

@bp.route('/cartera-empleados', methods=['GET'])
@admin_required
def reporte_cartera_empleados():
    """Genera reporte PDF de cartera de empleados con análisis IA"""
    try:
        empleados = Empleado.query.filter_by(activo=True).order_by(Empleado.nombres).all()
        
        # Crear PDF
        pdf = PDFGenerator("Cartera de Empleados")
        pdf.add_header(subtitle="CONFIDENCIAL - Solo para Administración")
        
        if not empleados:
            pdf.add_paragraph("<b>No hay empleados registrados.</b>")
        else:
            # ====== ANÁLISIS CON IA ======
            try:
                ai_analyzer = AIAnalyzer()
                total_salarios = sum(float(e.salario) for e in empleados if e.salario)
                
                empleados_data = []
                for e in empleados:
                    empleados_data.append({
                        'nombre': f"{e.nombres} {e.apellidos}",
                        'puesto': e.puesto,
                        'salario': float(e.salario) if e.salario else 0
                    })
                
                analisis_ia = ai_analyzer.analizar_cartera_empleados(empleados_data, total_salarios)
                pdf.add_ai_analysis_section(analisis_ia)
                pdf.add_spacer()
            except Exception as e:
                print(f"Error análisis IA: {str(e)}")
            
            # Tabla de empleados
            data = [['Código', 'Nombre Completo', 'Puesto', 'Teléfono', 'Salario']]
            for empleado in empleados:
                nombre_completo = f"{empleado.nombres} {empleado.apellidos}"
                salario = f"Q{float(empleado.salario):,.2f}" if empleado.salario else 'N/A'
                
                data.append([
                    empleado.codigo_empleado,
                    nombre_completo[:25],
                    (empleado.puesto[:20] if empleado.puesto else 'N/A'),
                    empleado.telefono or 'N/A',
                    salario
                ])
            
            pdf.add_table(data, col_widths=[1*inch, 2*inch, 1.5*inch, 1.2*inch, 1.3*inch])
            
            # Resumen
            pdf.add_spacer()
            total_salarios = sum(float(e.salario) for e in empleados if e.salario)
            pdf.add_summary_box([
                ('Total de Empleados Activos:', len(empleados)),
                ('TOTAL PLANILLA MENSUAL:', total_salarios)
            ])
        
        buffer = pdf.get_pdf()
        filename = f"cartera_empleados_{datetime.now().strftime('%Y%m%d')}.pdf"
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=filename)
        
    except Exception as e:
        return error_response('Error al generar reporte', error=str(e), status=500)

@bp.route('/cierre-mensual', methods=['GET'])
@admin_required
def reporte_cierre_mensual():
    """Genera reporte PDF de cierre mensual con análisis IA"""
    try:
        mes_str = request.args.get('mes')
        año_str = request.args.get('año')
        
        if mes_str and año_str:
            mes = int(mes_str)
            año = int(año_str)
        else:
            hoy = datetime.now()
            mes = hoy.month
            año = hoy.year
        
        if mes < 1 or mes > 12:
            return error_response('Mes inválido', status=400)
        
        # Rango del mes
        fecha_inicio = datetime(año, mes, 1)
        if mes == 12:
            fecha_fin = datetime(año + 1, 1, 1) - timedelta(seconds=1)
        else:
            fecha_fin = datetime(año, mes + 1, 1) - timedelta(seconds=1)
        
        # Obtener cierres
        cierres = CierreCaja.query.filter(
            and_(
                CierreCaja.fecha_apertura >= fecha_inicio,
                CierreCaja.fecha_apertura <= fecha_fin,
                CierreCaja.fecha_cierre != None,
                CierreCaja.activo == True
            )
        ).order_by(CierreCaja.fecha_apertura).all()
        
        # Crear PDF
        meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
        
        pdf = PDFGenerator("Reporte de Cierre Mensual")
        pdf.add_header(subtitle=f"Mes: {meses[mes-1]} {año}")
        
        if not cierres:
            pdf.add_paragraph(f"<b>No se encontraron cierres para {meses[mes-1]} {año}.</b>")
        else:
            # ====== ANÁLISIS CON IA ======
            try:
                ai_analyzer = AIAnalyzer()
                cierres_data = []
                for c in cierres:
                    cierres_data.append({
                        'fecha': c.fecha_apertura.strftime('%d/%m/%Y'),
                        'total_ventas': float(c.total_ventas),
                        'total_efectivo': float(c.total_efectivo),
                        'diferencia': float(c.diferencia)
                    })
                
                analisis_ia = ai_analyzer.analizar_cierre_mensual(cierres_data, meses[mes-1], str(año))
                pdf.add_ai_analysis_section(analisis_ia)
                pdf.add_spacer()
            except Exception as e:
                print(f"Error análisis IA: {str(e)}")
            
            # Gráfica de ventas diarias
            try:
                ventas_diarias = {}
                for c in cierres:
                    dia = c.fecha_apertura.strftime('%d')
                    ventas_diarias[dia] = float(c.total_ventas)
                
                if ventas_diarias:
                    dias = sorted(ventas_diarias.keys(), key=lambda x: int(x))
                    valores = [ventas_diarias[d] for d in dias]
                    pdf.add_chart('line', {'labels': dias, 'values': valores}, 'Ventas Diarias del Mes')
            except Exception as e:
                print(f"Error gráfica: {str(e)}")
            
            # Tabla de cierres
            data = [['No. Cierre', 'Fecha', 'Usuario', 'Ventas', 'Efectivo', 'Diferencia']]
            for cierre in cierres:
                usuario_nombre = f"{cierre.usuario.nombres} {cierre.usuario.apellidos}"
                diferencia_str = f"Q{float(cierre.diferencia):,.2f}"
                if float(cierre.diferencia) > 0:
                    diferencia_str = f"+{diferencia_str}"
                
                data.append([
                    cierre.numero_cierre,
                    cierre.fecha_apertura.strftime('%d/%m'),
                    usuario_nombre[:15],
                    f"Q{float(cierre.total_ventas):,.2f}",
                    f"Q{float(cierre.total_efectivo):,.2f}",
                    diferencia_str
                ])
            
            pdf.add_table(data, col_widths=[1.8*inch, 0.8*inch, 1.2*inch, 1.2*inch, 1.2*inch, 1*inch])
            
            # Resumen
            pdf.add_spacer()
            suma_ventas = sum(float(c.total_ventas) for c in cierres)
            suma_efectivo = sum(float(c.total_efectivo) for c in cierres)
            suma_diferencias = sum(float(c.diferencia) for c in cierres)
            
            pdf.add_summary_box([
                ('Total de Cierres:', len(cierres)),
                ('Total Ventas del Mes:', suma_ventas),
                ('Total Efectivo Contado:', suma_efectivo),
                ('Diferencia Neta del Mes:', suma_diferencias)
            ])
        
        buffer = pdf.get_pdf()
        filename = f"cierre_mensual_{año}{mes:02d}.pdf"
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name=filename)
        
    except Exception as e:
        return error_response('Error al generar reporte', error=str(e), status=500)