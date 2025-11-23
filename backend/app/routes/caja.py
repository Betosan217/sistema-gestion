"""
Rutas para gestión de cierres de caja diarios.
UNA CAJA POR DÍA para todo el negocio (no por usuario).
Incluye todas las ventas, compras, gastos y devoluciones.
"""

from flask import Blueprint, request
from datetime import datetime
from sqlalchemy import and_, func
from app import db
from app.models.caja import CierreCaja
from app.models.venta import Venta, Devolucion
from app.models.compra import Compra
from app.models.gasto import GastoOperativo
from app.utils.decorators import admin_required, empleado_required, get_current_user
from app.utils.responses import success_response, error_response, paginated_response

bp = Blueprint('caja', __name__, url_prefix='/api/caja')

@bp.route('/abrir', methods=['POST'])
@empleado_required
def abrir_caja():
    """
    Abre una nueva caja del día.
    UNA sola caja por día para todo el negocio.
    Sugiere monto inicial desde el cierre anterior.
    
    Body JSON:
    {
        "monto_inicial": 100.00,  // Sugerido automáticamente del cierre anterior
        "observaciones": "Apertura día"
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar monto inicial
        if data.get('monto_inicial') is None:
            return error_response('El monto inicial es requerido', status=400)
        
        monto_inicial = float(data['monto_inicial'])
        if monto_inicial < 0:
            return error_response('El monto inicial no puede ser negativo', status=400)
        
        # Verificar si ya existe una caja abierta HOY (sin importar usuario)
        hoy_inicio = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        hoy_fin = datetime.now().replace(hour=23, minute=59, second=59, microsecond=999999)
        
        caja_existente = CierreCaja.query.filter(
            and_(
                CierreCaja.fecha_apertura >= hoy_inicio,
                CierreCaja.fecha_apertura <= hoy_fin,
                CierreCaja.activo == True,
                CierreCaja.fecha_cierre == None
            )
        ).first()
        
        if caja_existente:
            return error_response(
                f'Ya existe una caja abierta hoy. Número: {caja_existente.numero_cierre}',
                status=400
            )
        
        # Generar número de cierre
        numero_cierre = CierreCaja.generar_numero_cierre()
        
        # Crear apertura de caja
        nuevo_cierre = CierreCaja(
            numero_cierre=numero_cierre,
            id_usuario=current_user.id_usuario,
            fecha_apertura=datetime.utcnow(),
            fecha_cierre=None,
            monto_inicial=monto_inicial,
            total_efectivo=0,
            total_ventas=0,
            total_compras=0,
            total_gastos=0,
            total_devoluciones=0,
            diferencia=0,
            observaciones=data.get('observaciones'),
            usuario_creacion=current_user.nombre_usuario
        )
        
        db.session.add(nuevo_cierre)
        db.session.commit()
        
        return success_response(
            data=nuevo_cierre.to_dict(),
            message='Caja abierta exitosamente',
            status=201
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al abrir caja', error=str(e), status=500)

@bp.route('/sugerir-monto-inicial', methods=['GET'])
@empleado_required
def sugerir_monto_inicial():
    """
    Obtiene el monto inicial sugerido desde el último cierre.
    Devuelve el total_efectivo del último cierre cerrado.
    """
    try:
        # Buscar último cierre CERRADO (fecha_cierre no nula)
        ultimo_cierre = CierreCaja.query.filter(
            and_(
                CierreCaja.activo == True,
                CierreCaja.fecha_cierre != None
            )
        ).order_by(CierreCaja.fecha_cierre.desc()).first()
        
        if not ultimo_cierre:
            # No hay cierres previos, sugerir 0
            return success_response(
                data={
                    'monto_sugerido': 0,
                    'tiene_cierre_previo': False,
                    'mensaje': 'No hay cierres anteriores. Ingrese el monto inicial manualmente.'
                },
                message='Sin cierres previos'
            )
        
        return success_response(
            data={
                'monto_sugerido': float(ultimo_cierre.total_efectivo),
                'tiene_cierre_previo': True,
                'ultimo_cierre': ultimo_cierre.to_dict(),
                'mensaje': f'Monto sugerido del cierre {ultimo_cierre.numero_cierre}'
            },
            message='Monto inicial sugerido'
        )
        
    except Exception as e:
        return error_response('Error al obtener monto sugerido', error=str(e), status=500)

@bp.route('/actual', methods=['GET'])
@empleado_required
def obtener_caja_actual():
    """
    Obtiene la caja actualmente abierta del día.
    Cualquier usuario puede verla (es UNA caja para todo el negocio).
    """
    try:
        # Buscar caja abierta HOY (sin importar usuario)
        hoy_inicio = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        
        caja_abierta = CierreCaja.query.filter(
            and_(
                CierreCaja.fecha_apertura >= hoy_inicio,
                CierreCaja.activo == True,
                CierreCaja.fecha_cierre == None
            )
        ).first()
        
        if not caja_abierta:
            return error_response('No hay caja abierta actualmente', status=404)
        
        # Calcular TODAS las ventas del día (efectivo + tarjeta + transferencia)
        todas_ventas = Venta.query.filter(
            and_(
                Venta.fecha_venta >= caja_abierta.fecha_apertura,
                Venta.activo == True
            )
        ).all()
        
        total_todas_ventas = sum(float(v.total_venta) for v in todas_ventas)
        cantidad_ventas = len(todas_ventas)
        
        # Agrupar ventas por método de pago
        ventas_por_metodo = {
            'efectivo': sum(float(v.total_venta) for v in todas_ventas if v.metodo_pago == 'efectivo'),
            'tarjeta': sum(float(v.total_venta) for v in todas_ventas if v.metodo_pago == 'tarjeta'),
            'transferencia': sum(float(v.total_venta) for v in todas_ventas if v.metodo_pago == 'transferencia')
        }
        
        # Calcular TODAS las compras del día
        compras = Compra.query.filter(
            and_(
                Compra.fecha_compra >= caja_abierta.fecha_apertura,
                Compra.activo == True
            )
        ).all()
        
        total_compras = sum(float(c.total_compra) for c in compras)
        cantidad_compras = len(compras)
        
        # Calcular TODOS los gastos del día
        gastos = GastoOperativo.query.filter(
            and_(
                GastoOperativo.fecha_gasto >= caja_abierta.fecha_apertura,
                GastoOperativo.activo == True
            )
        ).all()
        
        total_gastos = sum(float(g.monto) for g in gastos)
        cantidad_gastos = len(gastos)
        
        # Calcular devoluciones del día
        devoluciones = Devolucion.query.filter(
            and_(
                Devolucion.fecha_devolucion >= caja_abierta.fecha_apertura,
                Devolucion.activo == True
            )
        ).all()
        
        total_devoluciones = sum(float(d.total_devolucion) for d in devoluciones)
        
        # Calcular efectivo esperado
        # Fórmula: Monto Inicial + Ventas - Compras - Gastos - Devoluciones
        efectivo_esperado = (
            float(caja_abierta.monto_inicial) +
            total_todas_ventas -
            total_compras -
            total_gastos -
            total_devoluciones
        )
        
        caja_dict = caja_abierta.to_dict()
        caja_dict['resumen_dia'] = {
            'cantidad_ventas': cantidad_ventas,
            'total_ventas': total_todas_ventas,
            'ventas_por_metodo': ventas_por_metodo,
            'cantidad_compras': cantidad_compras,
            'total_compras': total_compras,
            'cantidad_gastos': cantidad_gastos,
            'total_gastos': total_gastos,
            'total_devoluciones': total_devoluciones,
            'efectivo_esperado': efectivo_esperado
        }
        
        return success_response(
            data=caja_dict,
            message='Caja actual obtenida'
        )
        
    except Exception as e:
        return error_response('Error al obtener caja actual', error=str(e), status=500)

@bp.route('/cerrar', methods=['POST'])
@empleado_required
def cerrar_caja():
    """
    Cierra la caja del día.
    Calcula totales automáticamente y registra diferencias.
    
    Body JSON:
    {
        "total_efectivo": 550.00,  // Efectivo contado físicamente
        "observaciones": "Cierre del día"
    }
    """
    try:
        data = request.get_json()
        current_user = get_current_user()
        
        # Validar total de efectivo contado
        if data.get('total_efectivo') is None:
            return error_response('Debe especificar el total de efectivo contado', status=400)
        
        total_efectivo_contado = float(data['total_efectivo'])
        if total_efectivo_contado < 0:
            return error_response('El total de efectivo no puede ser negativo', status=400)
        
        # Buscar caja abierta HOY (sin importar quién la abrió)
        hoy_inicio = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        
        caja_abierta = CierreCaja.query.filter(
            and_(
                CierreCaja.fecha_apertura >= hoy_inicio,
                CierreCaja.activo == True,
                CierreCaja.fecha_cierre == None
            )
        ).first()
        
        if not caja_abierta:
            return error_response('No hay caja abierta para cerrar', status=404)
        
        # Calcular TODAS las ventas desde la apertura
        todas_ventas = Venta.query.filter(
            and_(
                Venta.fecha_venta >= caja_abierta.fecha_apertura,
                Venta.fecha_venta <= datetime.utcnow(),
                Venta.activo == True
            )
        ).all()
        
        total_ventas = sum(float(v.total_venta) for v in todas_ventas)
        
        # Calcular TODAS las compras desde la apertura
        compras = Compra.query.filter(
            and_(
                Compra.fecha_compra >= caja_abierta.fecha_apertura,
                Compra.fecha_compra <= datetime.utcnow(),
                Compra.activo == True
            )
        ).all()
        
        total_compras = sum(float(c.total_compra) for c in compras)
        
        # Calcular TODOS los gastos desde la apertura
        gastos = GastoOperativo.query.filter(
            and_(
                GastoOperativo.fecha_gasto >= caja_abierta.fecha_apertura,
                GastoOperativo.fecha_gasto <= datetime.utcnow(),
                GastoOperativo.activo == True
            )
        ).all()
        
        total_gastos = sum(float(g.monto) for g in gastos)
        
        # Calcular devoluciones
        devoluciones = Devolucion.query.filter(
            and_(
                Devolucion.fecha_devolucion >= caja_abierta.fecha_apertura,
                Devolucion.fecha_devolucion <= datetime.utcnow(),
                Devolucion.activo == True
            )
        ).all()
        
        total_devoluciones = sum(float(d.total_devolucion) for d in devoluciones)
        
        # Calcular efectivo esperado
        # Fórmula: Monto Inicial + Ventas - Compras - Gastos - Devoluciones
        efectivo_esperado = (
            float(caja_abierta.monto_inicial) +
            total_ventas -
            total_compras -
            total_gastos -
            total_devoluciones
        )
        
        # Calcular diferencia (puede ser positivo o negativo)
        # Diferencia = Efectivo Contado - Efectivo Esperado
        diferencia = total_efectivo_contado - efectivo_esperado
        
        # Actualizar el cierre
        caja_abierta.fecha_cierre = datetime.utcnow()
        caja_abierta.total_efectivo = total_efectivo_contado
        caja_abierta.total_ventas = total_ventas
        caja_abierta.total_compras = total_compras
        caja_abierta.total_gastos = total_gastos
        caja_abierta.total_devoluciones = total_devoluciones
        caja_abierta.diferencia = diferencia
        
        # Agregar observaciones del cierre
        if data.get('observaciones'):
            obs_cierre = data['observaciones']
            if caja_abierta.observaciones:
                caja_abierta.observaciones += f"\nCierre: {obs_cierre}"
            else:
                caja_abierta.observaciones = f"Cierre: {obs_cierre}"
        
        # Agregar nota si hay diferencia significativa
        if abs(diferencia) > 0.01:  # Más de 1 centavo de diferencia
            tipo_diferencia = "sobrante" if diferencia > 0 else "faltante"
            nota = f"\nDiferencia detectada: {tipo_diferencia} de Q{abs(diferencia):.2f}"
            if caja_abierta.observaciones:
                caja_abierta.observaciones += nota
            else:
                caja_abierta.observaciones = nota
        
        db.session.commit()
        
        # Preparar respuesta detallada
        resultado = caja_abierta.to_dict()
        resultado['resumen'] = {
            'monto_inicial': float(caja_abierta.monto_inicial),
            'total_ventas': total_ventas,
            'total_compras': total_compras,
            'total_gastos': total_gastos,
            'total_devoluciones': total_devoluciones,
            'efectivo_esperado': efectivo_esperado,
            'efectivo_contado': total_efectivo_contado,
            'diferencia': diferencia,
            'estado_diferencia': 'exacto' if abs(diferencia) < 0.01 else ('sobrante' if diferencia > 0 else 'faltante')
        }
        
        mensaje = 'Caja cerrada exitosamente'
        if abs(diferencia) > 0.01:
            tipo = 'sobrante' if diferencia > 0 else 'faltante'
            mensaje += f'. Se detectó un {tipo} de Q{abs(diferencia):.2f}'
        
        return success_response(
            data=resultado,
            message=mensaje
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al cerrar caja', error=str(e), status=500)

@bp.route('', methods=['GET'])
@empleado_required
def listar_cierres():
    """
    Lista todos los cierres de caja con paginación y filtros.
    Ahora compatible con SQL Server (requiere ORDER BY para paginación).
    """
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        fecha_desde = request.args.get('fecha_desde', type=str)
        fecha_hasta = request.args.get('fecha_hasta', type=str)
        solo_abiertos = request.args.get('solo_abiertos', 'false', type=str)
        
        # Query base con EAGER LOADING
        query = CierreCaja.query.options(
            db.joinedload(CierreCaja.usuario)
        ).filter_by(activo=True)
        
        # Filtro: Solo cajas abiertas (sin fecha de cierre)
        if solo_abiertos.lower() == 'true':
            query = query.filter(CierreCaja.fecha_cierre == None)
        
        # Filtro: Rango de fechas
        if fecha_desde:
            try:
                fecha_desde_dt = datetime.strptime(fecha_desde, '%Y-%m-%d')
                query = query.filter(CierreCaja.fecha_apertura >= fecha_desde_dt)
            except ValueError:
                return error_response('Formato de fecha_desde inválido. Use YYYY-MM-DD', status=400)
        
        if fecha_hasta:
            try:
                fecha_hasta_dt = datetime.strptime(fecha_hasta, '%Y-%m-%d').replace(
                    hour=23, minute=59, second=59
                )
                query = query.filter(CierreCaja.fecha_apertura <= fecha_hasta_dt)
            except ValueError:
                return error_response('Formato de fecha_hasta inválido. Use YYYY-MM-DD', status=400)
        
        # ✅ CORRECCIÓN: Agregar ORDER BY antes de paginar (requerido por SQL Server)
        # Ordenar por fecha de apertura descendente (más recientes primero)
        query = query.order_by(CierreCaja.fecha_apertura.desc())
        
        # Paginar
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        # Convertir a dict DENTRO de la sesión activa
        cierres = []
        for c in pagination.items:
            try:
                cierres.append(c.to_dict())
            except Exception as e:
                print(f"⚠️ Error al convertir cierre {c.id_cierre}: {e}")
                continue
        
        return paginated_response(
            items=cierres,
            page=page,
            per_page=per_page,
            total=pagination.total,
            message=f'{pagination.total} cierres encontrados'
        )
        
    except Exception as e:
        print(f"❌ Error completo: {e}")
        import traceback
        traceback.print_exc()
        return error_response('Error al listar cierres', error=str(e), status=500)

@bp.route('/<int:id_cierre>', methods=['GET'])
@empleado_required
def obtener_cierre(id_cierre):
    """
    Obtiene un cierre de caja por su ID con detalles completos.
    """
    try:
        cierre = CierreCaja.query.get(id_cierre)
        
        if not cierre:
            return error_response('Cierre no encontrado', status=404)
        
        # Obtener ventas del periodo
        ventas = Venta.query.filter(
            and_(
                Venta.fecha_venta >= cierre.fecha_apertura,
                Venta.fecha_venta <= (cierre.fecha_cierre or datetime.utcnow()),
                Venta.activo == True
            )
        ).all()
        
        # Agrupar por método de pago
        ventas_por_metodo = {
            'efectivo': [],
            'tarjeta': [],
            'transferencia': []
        }
        
        for venta in ventas:
            ventas_por_metodo[venta.metodo_pago].append(venta.to_dict(include_detalles=False))
        
        # Obtener compras del periodo
        compras = Compra.query.filter(
            and_(
                Compra.fecha_compra >= cierre.fecha_apertura,
                Compra.fecha_compra <= (cierre.fecha_cierre or datetime.utcnow()),
                Compra.activo == True
            )
        ).all()
        
        # Obtener gastos del periodo
        gastos = GastoOperativo.query.filter(
            and_(
                GastoOperativo.fecha_gasto >= cierre.fecha_apertura,
                GastoOperativo.fecha_gasto <= (cierre.fecha_cierre or datetime.utcnow()),
                GastoOperativo.activo == True
            )
        ).all()
        
        # Obtener devoluciones del periodo
        devoluciones = Devolucion.query.filter(
            and_(
                Devolucion.fecha_devolucion >= cierre.fecha_apertura,
                Devolucion.fecha_devolucion <= (cierre.fecha_cierre or datetime.utcnow()),
                Devolucion.activo == True
            )
        ).all()
        
        cierre_dict = cierre.to_dict()
        cierre_dict['detalles'] = {
            'ventas_por_metodo': {
                'efectivo': {
                    'cantidad': len(ventas_por_metodo['efectivo']),
                    'total': sum(float(v['total_venta']) for v in ventas_por_metodo['efectivo']),
                    'ventas': ventas_por_metodo['efectivo']
                },
                'tarjeta': {
                    'cantidad': len(ventas_por_metodo['tarjeta']),
                    'total': sum(float(v['total_venta']) for v in ventas_por_metodo['tarjeta']),
                    'ventas': ventas_por_metodo['tarjeta']
                },
                'transferencia': {
                    'cantidad': len(ventas_por_metodo['transferencia']),
                    'total': sum(float(v['total_venta']) for v in ventas_por_metodo['transferencia']),
                    'ventas': ventas_por_metodo['transferencia']
                }
            },
            'compras': {
                'cantidad': len(compras),
                'total': sum(float(c.total_compra) for c in compras),
                'lista': [c.to_dict(include_detalles=False) for c in compras]
            },
            'gastos': {
                'cantidad': len(gastos),
                'total': sum(float(g.monto) for g in gastos),
                'lista': [g.to_dict() for g in gastos]
            },
            'devoluciones': {
                'cantidad': len(devoluciones),
                'total': sum(float(d.total_devolucion) for d in devoluciones),
                'lista': [d.to_dict(include_detalles=False) for d in devoluciones]
            }
        }
        
        return success_response(
            data=cierre_dict,
            message='Cierre obtenido'
        )
        
    except Exception as e:
        return error_response('Error al obtener cierre', error=str(e), status=500)

@bp.route('/<int:id_cierre>', methods=['PUT'])
@admin_required
def actualizar_cierre(id_cierre):
    """
    Actualiza observaciones de un cierre.
    Solo admin puede editar. No permite cambiar montos.
    """
    try:
        data = request.get_json()
        
        cierre = CierreCaja.query.get(id_cierre)
        
        if not cierre:
            return error_response('Cierre no encontrado', status=404)
        
        # Solo permitir actualizar observaciones
        if 'observaciones' in data:
            cierre.observaciones = data['observaciones']
        
        db.session.commit()
        
        return success_response(
            data=cierre.to_dict(),
            message='Cierre actualizado exitosamente'
        )
        
    except Exception as e:
        db.session.rollback()
        return error_response('Error al actualizar cierre', error=str(e), status=500)
