"""
Servicio de análisis con IA usando Groq (GRATIS)
Versión completa con todos los tipos de reportes
"""

import os
from groq import Groq
from typing import Dict, List

class AIAnalyzer:
    """Genera análisis de datos usando Groq AI (gratis y rápido)"""
    
    def __init__(self):
        # Leer API key desde variables de entorno
        api_key = os.getenv('GROQ_API_KEY')
        if not api_key:
            raise ValueError("GROQ_API_KEY no encontrada en variables de entorno")
        
        self.client = Groq(api_key=api_key)
        self.model = "llama-3.3-70b-versatile"
    
    # ==================== ANÁLISIS DE VENTAS ====================
    
    def analizar_ventas(self, ventas_data: List[Dict], fecha: str) -> str:
        """Analiza datos de ventas y genera un reporte profesional"""
        try:
            total_ventas = len(ventas_data)
            if total_ventas == 0:
                return "No hay datos de ventas para analizar."
            
            monto_total = sum(float(v.get('total', 0)) for v in ventas_data)
            promedio = monto_total / total_ventas
            
            # Agrupar por método de pago
            metodos = {}
            for venta in ventas_data:
                metodo = venta.get('metodo_pago', 'Efectivo')
                if metodo not in metodos:
                    metodos[metodo] = {'cantidad': 0, 'total': 0}
                metodos[metodo]['cantidad'] += 1
                metodos[metodo]['total'] += float(venta.get('total', 0))
            
            # Encontrar ventas destacadas
            ventas_ordenadas = sorted(ventas_data, key=lambda x: float(x.get('total', 0)), reverse=True)
            venta_mayor = ventas_ordenadas[0] if ventas_ordenadas else None
            venta_menor = ventas_ordenadas[-1] if ventas_ordenadas else None
            
            prompt = f"""Eres un analista de ventas experto. Analiza las siguientes ventas del día {fecha} y genera un reporte profesional en español.

DATOS DEL REPORTE:
- Fecha: {fecha}
- Total de ventas: {total_ventas}
- Monto total: Q{monto_total:,.2f}
- Ticket promedio: Q{promedio:,.2f}
- Venta mayor: Q{float(venta_mayor.get('total', 0)):,.2f} ({venta_mayor.get('metodo_pago', 'N/A')})
- Venta menor: Q{float(venta_menor.get('total', 0)):,.2f} ({venta_menor.get('metodo_pago', 'N/A')})

VENTAS POR MÉTODO DE PAGO:
{self._format_metodos_pago(metodos)}

DISTRIBUCIÓN POR HORA:
{self._analizar_distribucion_horaria(ventas_data)}

Genera un análisis profesional con estas 4 secciones (usa emojis al inicio de cada sección):

📊 RESUMEN EJECUTIVO
[Visión general del día en 2-3 oraciones]

💰 ANÁLISIS DE RENDIMIENTO
[Evaluación del desempeño: ¿fue un buen día? ¿por qué? Menciona ticket promedio y comparación]

🔍 PATRONES IDENTIFICADOS
[Métodos de pago preferidos, horarios con más actividad, comportamiento de clientes]

✅ RECOMENDACIONES
[2-3 sugerencias concretas para mejorar ventas futuras]

IMPORTANTE: 
- Escribe en formato directo y profesional
- Máximo 300 palabras en total
- No uses markdown (**, ##, etc.), solo texto plano con emojis
- Sé específico con los números y porcentajes"""

            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un analista de ventas profesional que genera reportes claros y accionables en español."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                temperature=0.7,
                max_tokens=800,
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error al generar análisis con Groq: {str(e)}")
            return self._analisis_basico_ventas(ventas_data, fecha, monto_total, promedio, metodos)
    
    # ==================== ANÁLISIS DE COMPRAS ====================
    
    def analizar_compras(self, compras_data: List[Dict], fecha_desde: str, fecha_hasta: str) -> str:
        """Analiza datos de compras en un período"""
        try:
            total_compras = len(compras_data)
            if total_compras == 0:
                return "No hay datos de compras para analizar en este período."
            
            monto_total = sum(float(c.get('total', 0)) for c in compras_data)
            promedio = monto_total / total_compras
            
            # Agrupar por proveedor
            proveedores = {}
            for compra in compras_data:
                prov = compra.get('proveedor', 'Desconocido')
                if prov not in proveedores:
                    proveedores[prov] = {'cantidad': 0, 'total': 0}
                proveedores[prov]['cantidad'] += 1
                proveedores[prov]['total'] += float(compra.get('total', 0))
            
            # Top 3 proveedores
            top_proveedores = sorted(proveedores.items(), key=lambda x: x[1]['total'], reverse=True)[:3]
            
            prompt = f"""Analiza estas compras del período {fecha_desde} al {fecha_hasta}:

RESUMEN:
- Total de compras: {total_compras}
- Inversión total: Q{monto_total:,.2f}
- Promedio por compra: Q{promedio:,.2f}
- Cantidad de proveedores: {len(proveedores)}

TOP 3 PROVEEDORES:
{self._format_top_proveedores(top_proveedores)}

TODOS LOS PROVEEDORES:
{self._format_proveedores(proveedores)}

Genera análisis con estas secciones (usa emojis):

📦 RESUMEN DEL PERÍODO
[Visión general de las compras realizadas]

💼 ANÁLISIS DE PROVEEDORES
[Concentración de compras, diversificación, dependencia de proveedores]

📈 OBSERVACIONES CLAVE
[Patrones de compra, montos, frecuencia]

✅ RECOMENDACIONES
[Sugerencias para optimizar compras y relaciones con proveedores]

Máximo 300 palabras, texto plano con emojis."""

            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un analista de compras y supply chain."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                temperature=0.7,
                max_tokens=800,
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error Groq: {str(e)}")
            return self._analisis_basico_compras(compras_data, fecha_desde, fecha_hasta, monto_total, promedio, proveedores)
    
    # ==================== ANÁLISIS DE INVENTARIO ====================
    
    def analizar_inventario(self, productos_data: List[Dict], productos_bajo_stock: int, 
                           productos_vencer: int, valor_total: float, total_productos: int = 0) -> str:
        """Analiza estado del inventario con datos detallados"""
        try:
            porcentaje_bajo = (productos_bajo_stock / total_productos * 100) if total_productos > 0 else 0
            porcentaje_vencer = (productos_vencer / total_productos * 100) if total_productos > 0 else 0
            
            # Analizar categorías más críticas
            categorias_criticas = {}
            for prod in productos_data:
                if prod.get('stock_actual', 0) <= prod.get('stock_minimo', 0):
                    cat = prod.get('categoria', 'Sin categoría')
                    categorias_criticas[cat] = categorias_criticas.get(cat, 0) + 1
            
            categorias_texto = '\n'.join([f"- {cat}: {cant} productos" for cat, cant in sorted(categorias_criticas.items(), key=lambda x: x[1], reverse=True)[:5]])
            
            prompt = f"""Analiza este inventario:

INDICADORES CLAVE:
- Total de productos: {total_productos}
- Productos con stock bajo: {productos_bajo_stock} ({porcentaje_bajo:.1f}%)
- Productos próximos a vencer: {productos_vencer} ({porcentaje_vencer:.1f}%)
- Valor total del inventario: Q{valor_total:,.2f}

CATEGORÍAS CON MÁS PRODUCTOS EN STOCK BAJO:
{categorias_texto if categorias_texto else 'Ninguna'}

Genera análisis con estas secciones (usa emojis):

📊 ESTADO GENERAL
[Evaluación del estado del inventario, nivel de criticidad]

⚠️ ALERTAS CRÍTICAS
[Análisis de productos con stock bajo y próximos a vencer, impacto en el negocio]

🎯 RIESGOS IDENTIFICADOS
[Riesgos de desabastecimiento, pérdidas por vencimiento, categorías más afectadas]

✅ ACCIONES RECOMENDADAS
[Prioridades inmediatas: qué hacer primero, qué categorías atender urgente]

Máximo 280 palabras, texto plano con emojis."""

            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un especialista en gestión de inventarios y control de stock."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                temperature=0.7,
                max_tokens=700,
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error Groq: {str(e)}")
            return self._analisis_basico_inventario(productos_bajo_stock, productos_vencer, valor_total)
    
    # ==================== ANÁLISIS DE CLIENTES ====================
    
    def analizar_cartera_clientes(self, clientes_data: List[Dict]) -> str:
        """Analiza la cartera de clientes"""
        try:
            total_clientes = len(clientes_data)
            if total_clientes == 0:
                return "No hay clientes para analizar."
            
            # Analizar datos de contacto
            con_email = sum(1 for c in clientes_data if c.get('email'))
            con_telefono = sum(1 for c in clientes_data if c.get('telefono'))
            con_nit = sum(1 for c in clientes_data if c.get('nit') and c.get('nit') != 'CF')
            
            porcentaje_email = (con_email / total_clientes * 100)
            porcentaje_telefono = (con_telefono / total_clientes * 100)
            porcentaje_nit = (con_nit / total_clientes * 100)
            
            prompt = f"""Analiza esta cartera de clientes:

DATOS:
- Total de clientes activos: {total_clientes}
- Clientes con email: {con_email} ({porcentaje_email:.1f}%)
- Clientes con teléfono: {con_telefono} ({porcentaje_telefono:.1f}%)
- Clientes con NIT: {con_nit} ({porcentaje_nit:.1f}%)

Genera análisis con estas secciones (usa emojis):

👥 ESTADO DE LA CARTERA
[Evaluación general de la base de clientes]

📊 CALIDAD DE DATOS
[Análisis de completitud de información de contacto y facturación]

🎯 OPORTUNIDADES
[Potencial de crecimiento, segmentación, campañas]

✅ RECOMENDACIONES
[Acciones para mejorar la gestión de clientes y comunicación]

Máximo 250 palabras, texto plano con emojis."""

            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un especialista en CRM y gestión de relaciones con clientes."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                temperature=0.7,
                max_tokens=700,
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error Groq: {str(e)}")
            return self._analisis_basico_clientes(total_clientes, porcentaje_email, porcentaje_telefono)
    
    # ==================== ANÁLISIS DE PROVEEDORES ====================
    
    def analizar_cartera_proveedores(self, proveedores_data: List[Dict]) -> str:
        """Analiza la cartera de proveedores"""
        try:
            total_proveedores = len(proveedores_data)
            if total_proveedores == 0:
                return "No hay proveedores para analizar."
            
            # Analizar datos de contacto
            con_email = sum(1 for p in proveedores_data if p.get('email'))
            con_telefono = sum(1 for p in proveedores_data if p.get('telefono'))
            con_contacto = sum(1 for p in proveedores_data if p.get('nombre_contacto'))
            
            porcentaje_completos = ((con_email and con_telefono and con_contacto) / total_proveedores * 100) if total_proveedores > 0 else 0
            
            prompt = f"""Analiza esta cartera de proveedores:

DATOS:
- Total de proveedores activos: {total_proveedores}
- Proveedores con email: {con_email}
- Proveedores con teléfono: {con_telefono}
- Proveedores con contacto designado: {con_contacto}

Genera análisis con estas secciones (usa emojis):

🏢 ESTADO DE LA RED DE PROVEEDORES
[Evaluación de la base de proveedores y diversificación]

📊 CALIDAD DE RELACIONES
[Análisis de información de contacto y comunicación]

🎯 GESTIÓN DE RIESGOS
[Dependencia de proveedores, necesidad de diversificación]

✅ RECOMENDACIONES
[Acciones para fortalecer relaciones y mejorar procurement]

Máximo 250 palabras, texto plano con emojis."""

            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un especialista en gestión de proveedores y procurement."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                temperature=0.7,
                max_tokens=700,
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error Groq: {str(e)}")
            return self._analisis_basico_proveedores(total_proveedores)
    
    # ==================== ANÁLISIS DE EMPLEADOS ====================
    
    def analizar_cartera_empleados(self, empleados_data: List[Dict], total_planilla: float) -> str:
        """Analiza la cartera de empleados"""
        try:
            total_empleados = len(empleados_data)
            if total_empleados == 0:
                return "No hay empleados para analizar."
            
            promedio_salario = total_planilla / total_empleados if total_empleados > 0 else 0
            
            # Analizar distribución de puestos
            puestos = {}
            for emp in empleados_data:
                puesto = emp.get('puesto', 'Sin especificar')
                puestos[puesto] = puestos.get(puesto, 0) + 1
            
            puestos_texto = '\n'.join([f"- {puesto}: {cant}" for puesto, cant in sorted(puestos.items(), key=lambda x: x[1], reverse=True)[:5]])
            
            prompt = f"""Analiza esta planilla de empleados (CONFIDENCIAL):

DATOS:
- Total de empleados activos: {total_empleados}
- Planilla mensual total: Q{total_planilla:,.2f}
- Salario promedio: Q{promedio_salario:,.2f}

DISTRIBUCIÓN POR PUESTO:
{puestos_texto}

Genera análisis con estas secciones (usa emojis):

👥 ESTRUCTURA ORGANIZACIONAL
[Evaluación de la estructura del equipo]

💰 ANÁLISIS DE COSTOS
[Análisis de planilla, distribución salarial]

📊 OBSERVACIONES CLAVE
[Equilibrio de carga, áreas de oportunidad]

✅ RECOMENDACIONES
[Sugerencias para optimización de recursos humanos]

Máximo 250 palabras, texto plano con emojis."""

            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un especialista en recursos humanos y gestión de talento."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                temperature=0.7,
                max_tokens=700,
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error Groq: {str(e)}")
            return self._analisis_basico_empleados(total_empleados, total_planilla, promedio_salario)
    
    # ==================== ANÁLISIS DE CIERRE MENSUAL ====================
    
    def analizar_cierre_mensual(self, cierres_data: List[Dict], mes: str, año: str) -> str:
        """Analiza el cierre mensual de caja"""
        try:
            total_cierres = len(cierres_data)
            if total_cierres == 0:
                return "No hay cierres de caja para analizar en este período."
            
            suma_ventas = sum(float(c.get('total_ventas', 0)) for c in cierres_data)
            suma_efectivo = sum(float(c.get('total_efectivo', 0)) for c in cierres_data)
            suma_diferencias = sum(float(c.get('diferencia', 0)) for c in cierres_data)
            
            cierres_exactos = sum(1 for c in cierres_data if abs(float(c.get('diferencia', 0))) < 0.01)
            cierres_sobrante = sum(1 for c in cierres_data if float(c.get('diferencia', 0)) > 0.01)
            cierres_faltante = sum(1 for c in cierres_data if float(c.get('diferencia', 0)) < -0.01)
            
            porcentaje_exactos = (cierres_exactos / total_cierres * 100) if total_cierres > 0 else 0
            
            prompt = f"""Analiza este cierre mensual de {mes} {año}:

RESUMEN:
- Total de cierres: {total_cierres}
- Ventas totales: Q{suma_ventas:,.2f}
- Efectivo contado: Q{suma_efectivo:,.2f}
- Diferencia neta: Q{suma_diferencias:,.2f}

PRECISIÓN:
- Cierres exactos: {cierres_exactos} ({porcentaje_exactos:.1f}%)
- Cierres con sobrante: {cierres_sobrante}
- Cierres con faltante: {cierres_faltante}

Genera análisis con estas secciones (usa emojis):

📊 RESUMEN DEL MES
[Evaluación general del desempeño del mes]

💰 ANÁLISIS DE CAJA
[Precisión en cierres, manejo de efectivo, diferencias]

⚠️ PUNTOS DE ATENCIÓN
[Inconsistencias, patrones de error, áreas de mejora]

✅ RECOMENDACIONES
[Acciones para mejorar control de caja y reducir diferencias]

Máximo 280 palabras, texto plano con emojis."""

            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un especialista en control de caja y auditoría financiera."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                temperature=0.7,
                max_tokens=700,
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error Groq: {str(e)}")
            return self._analisis_basico_cierre(total_cierres, suma_ventas, porcentaje_exactos)
    
    # ========== MÉTODOS AUXILIARES ==========
    
    def _format_metodos_pago(self, metodos: Dict) -> str:
        """Formatea métodos de pago"""
        lines = []
        total = sum(m['total'] for m in metodos.values()) if metodos else 0
        for metodo, stats in sorted(metodos.items(), key=lambda x: x[1]['total'], reverse=True):
            porcentaje = (stats['total'] / total * 100) if total > 0 else 0
            lines.append(f"- {metodo.title()}: {stats['cantidad']} ventas, Q{stats['total']:,.2f} ({porcentaje:.1f}%)")
        return '\n'.join(lines)
    
    def _analizar_distribucion_horaria(self, ventas_data: List[Dict]) -> str:
        """Analiza distribución de ventas por hora"""
        horas = {}
        for venta in ventas_data:
            hora = venta.get('hora', '')[:2]
            if hora:
                if hora not in horas:
                    horas[hora] = 0
                horas[hora] += 1
        
        if not horas:
            return "No hay datos de horario"
        
        hora_pico = max(horas.items(), key=lambda x: x[1])
        return f"Hora pico: {hora_pico[0]}:00 con {hora_pico[1]} ventas"
    
    def _format_proveedores(self, proveedores: Dict) -> str:
        """Formatea lista de proveedores"""
        lines = []
        for prov, stats in sorted(proveedores.items(), key=lambda x: x[1]['total'], reverse=True):
            lines.append(f"- {prov}: {stats['cantidad']} compras, Q{stats['total']:,.2f}")
        return '\n'.join(lines[:10])
    
    def _format_top_proveedores(self, top_proveedores: List) -> str:
        """Formatea top proveedores"""
        lines = []
        for i, (prov, stats) in enumerate(top_proveedores, 1):
            lines.append(f"{i}. {prov}: Q{stats['total']:,.2f} ({stats['cantidad']} compras)")
        return '\n'.join(lines)
    
    # ========== ANÁLISIS BÁSICOS (FALLBACK SIN IA) ==========
    
    def _analisis_basico_ventas(self, ventas_data, fecha, monto_total, promedio, metodos):
        mejor_metodo = max(metodos.items(), key=lambda x: x[1]['total'])[0] if metodos else 'N/A'
        return f"""📊 RESUMEN EJECUTIVO
El día {fecha} se registraron {len(ventas_data)} ventas con un total de Q{monto_total:,.2f}.

💰 ANÁLISIS DE RENDIMIENTO
Ticket promedio: Q{promedio:,.2f}. El método de pago más utilizado fue {mejor_metodo.title()}.

🔍 PATRONES IDENTIFICADOS
Distribución de pagos: {', '.join(f"{k.title()} ({v['cantidad']})" for k, v in metodos.items())}

✅ RECOMENDACIONES
Continuar monitoreando el desempeño y comparar con días anteriores."""
    
    def _analisis_basico_compras(self, compras_data, fecha_desde, fecha_hasta, monto_total, promedio, proveedores):
        return f"""📦 RESUMEN DEL PERÍODO
Período: {fecha_desde} al {fecha_hasta}
Total: {len(compras_data)} compras por Q{monto_total:,.2f}

💼 ANÁLISIS DE PROVEEDORES
Se trabajó con {len(proveedores)} proveedores.
Promedio por compra: Q{promedio:,.2f}

✅ RECOMENDACIONES
Revisar condiciones de pago y evaluar nuevos proveedores."""
    
    def _analisis_basico_inventario(self, productos_bajo_stock, productos_vencer, valor_total):
        return f"""📊 ESTADO GENERAL
Valor total del inventario: Q{valor_total:,.2f}

⚠️ ALERTAS CRÍTICAS
- {productos_bajo_stock} productos requieren reabastecimiento
- {productos_vencer} productos próximos a vencer

✅ ACCIONES RECOMENDADAS
Priorizar órdenes de compra y gestionar productos próximos a vencer."""
    
    def _analisis_basico_clientes(self, total, email_pct, telefono_pct):
        return f"""👥 ESTADO DE LA CARTERA
Total de {total} clientes activos registrados.

📊 CALIDAD DE DATOS
{email_pct:.1f}% con email, {telefono_pct:.1f}% con teléfono.

✅ RECOMENDACIONES
Completar información de contacto para mejor comunicación."""
    
    def _analisis_basico_proveedores(self, total):
        return f"""🏢 ESTADO DE LA RED DE PROVEEDORES
Total de {total} proveedores activos.

✅ RECOMENDACIONES
Mantener buenas relaciones y evaluar diversificación."""
    
    def _analisis_basico_empleados(self, total, planilla, promedio):
        return f"""👥 ESTRUCTURA ORGANIZACIONAL
Equipo de {total} empleados activos.

💰 ANÁLISIS DE COSTOS
Planilla mensual: Q{planilla:,.2f}
Promedio: Q{promedio:,.2f}

✅ RECOMENDACIONES
Monitorear carga de trabajo y desarrollo del equipo."""
    
    def _analisis_basico_cierre(self, total, ventas, exactitud):
        return f"""📊 RESUMEN DEL MES
{total} cierres de caja realizados.
Ventas totales: Q{ventas:,.2f}

💰 ANÁLISIS DE CAJA
Exactitud: {exactitud:.1f}% de cierres precisos.

✅ RECOMENDACIONES
Continuar con buenas prácticas de control de caja."""