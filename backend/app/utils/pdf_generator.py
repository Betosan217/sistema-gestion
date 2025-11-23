"""
Generador de PDFs mejorado con gráficas y análisis IA
"""

from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from io import BytesIO
import plotly.graph_objects as go
import plotly.express as px
import tempfile
import shutil
from pathlib import Path
from datetime import datetime, time
import warnings
warnings.filterwarnings('ignore', category=UserWarning, module='choreographer')


class PDFGenerator:
    """Generador de PDFs con gráficas y análisis IA"""
    
    def __init__(self, title):
        self.buffer = BytesIO()
        self.doc = SimpleDocTemplate(self.buffer, pagesize=letter)
        self.story = []
        self.styles = getSampleStyleSheet()
        self.title = title
        
        # Estilos personalizados
        self._create_custom_styles()
    
    def _create_custom_styles(self):
        """Crea estilos personalizados"""
        self.styles.add(ParagraphStyle(
            name='CustomHeading',
            parent=self.styles['Heading2'],
            fontSize=14,
            textColor=colors.HexColor('#1f2937'),
            spaceAfter=12
        ))
        
        self.styles.add(ParagraphStyle(
            name='AIAnalysis',
            parent=self.styles['BodyText'],
            fontSize=10,
            textColor=colors.HexColor('#374151'),
            alignment=TA_JUSTIFY,
            spaceAfter=6,
            leftIndent=10,
            rightIndent=10
        ))
    
    def add_header(self, subtitle=None):
        """Agrega encabezado mejorado"""
        # Título principal
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=self.styles['Title'],
            fontSize=20,
            textColor=colors.HexColor('#1f2937'),
            alignment=TA_CENTER,
            spaceAfter=6
        )
        self.story.append(Paragraph(self.title, title_style))
        
        # Subtítulo si existe
        if subtitle:
            subtitle_style = ParagraphStyle(
                'Subtitle',
                fontSize=11,
                textColor=colors.HexColor('#6b7280'),
                alignment=TA_CENTER,
                spaceAfter=12
            )
            self.story.append(Paragraph(subtitle, subtitle_style))
        
        # Fecha de generación
        fecha_gen = f"Generado el {datetime.now().strftime('%d/%m/%Y a las %H:%M')}"
        fecha_style = ParagraphStyle(
            'FechaGen',
            fontSize=9,
            textColor=colors.HexColor('#9ca3af'),
            alignment=TA_CENTER,
            spaceAfter=20
        )
        self.story.append(Paragraph(fecha_gen, fecha_style))
        
        # Línea separadora
        self.story.append(Spacer(1, 0.1*inch))
    def cleanup_temp_files(self):
        """Limpia archivos temporales de kaleido"""
        try:
            temp_dir = Path(tempfile.gettempdir())
            # Buscar directorios temporales de kaleido
            for item in temp_dir.glob('tmp*'):
                if item.is_dir():
                    try:
                        # Intentar eliminar directorios antiguos (más de 1 hora)
                        if (time.time() - item.stat().st_mtime) > 3600:
                            shutil.rmtree(item, ignore_errors=True)
                    except:
                        pass
        except:
            pass  # Silenciar errores de limpieza
    
    def add_ai_analysis_section(self, analysis_text: str):
        """
        Agrega sección de análisis generado por IA
        
        Args:
            analysis_text: Texto del análisis generado por Claude
        """
        # Título de la sección
        section_title = Paragraph(
            "📊 <b>ANÁLISIS INTELIGENTE</b>",
            self.styles['CustomHeading']
        )
        self.story.append(section_title)
        
        # Caja con fondo de color para el análisis
        analysis_paragraphs = analysis_text.split('\n')
        
        for para_text in analysis_paragraphs:
            if para_text.strip():
                # Detectar encabezados (líneas que terminan en :)
                if para_text.strip().endswith(':') or para_text.strip().startswith('**'):
                    style = self.styles['CustomHeading']
                    # Limpiar asteriscos de markdown
                    para_text = para_text.replace('**', '').replace('*', '')
                else:
                    style = self.styles['AIAnalysis']
                
                self.story.append(Paragraph(para_text, style))
        
        self.story.append(Spacer(1, 0.2*inch))

    def add_paragraph(self, text, style_name='BodyText'):
        """Agrega párrafo"""
        self.story.append(Paragraph(text, self.styles[style_name]))


    def add_chart(self, chart_type: str, data: dict, title: str, width=5.5*inch, height=3.5*inch):
        """
        Agrega una gráfica MODERNA con Plotly al PDF
        
        Args:
            chart_type: 'bar', 'line', 'pie'
            data: Diccionario con 'labels' y 'values'
            title: Título de la gráfica
            width: Ancho de la imagen en el PDF
            height: Alto de la imagen en el PDF
        """
        try:
            labels = data.get('labels', [])
            values = data.get('values', [])
            
            if not labels or not values or len(labels) != len(values):
                print(f"⚠️ Datos insuficientes para gráfica '{title}'")
                return
            
            # ==========================================
            # CONFIGURACIÓN DE COLORES MODERNOS
            # ==========================================
            colors_palette = [
                '#4f46e5',  # Indigo
                '#10b981',  # Emerald
                '#f59e0b',  # Amber
                '#ef4444',  # Red
                '#8b5cf6',  # Purple
                '#ec4899',  # Pink
                '#06b6d4',  # Cyan
                '#14b8a6',  # Teal
                '#f97316',  # Orange
                '#6366f1',  # Blue
            ]
            
            # ==========================================
            # GRÁFICA DE BARRAS CON PLOTLY
            # ==========================================
            if chart_type == 'bar':
                # Crear gradiente de colores
                num_bars = len(values)
                bar_colors = colors_palette * (num_bars // len(colors_palette) + 1)
                bar_colors = bar_colors[:num_bars]
                
                fig = go.Figure(data=[
                    go.Bar(
                        x=labels,
                        y=values,
                        marker=dict(
                            color=bar_colors,
                            line=dict(color='#1e293b', width=2),
                            pattern_shape="",  # Sin patrón
                        ),
                        text=[f'Q{v:,.0f}' for v in values],
                        textposition='outside',
                        textfont=dict(size=11, color='#1e293b', family='Arial Black'),
                        hovertemplate='<b>%{x}</b><br>Monto: Q%{y:,.2f}<extra></extra>',
                        hoverlabel=dict(
                            bgcolor='white',
                            font_size=12,
                            font_family='Arial'
                        )
                    )
                ])
                
                # Configurar layout profesional
                fig.update_layout(
                    title=dict(
                        text=f'<b>{title}</b>',
                        x=0.02,
                        y=0.98,
                        xanchor='left',
                        yanchor='top',
                        font=dict(size=16, color='#1e293b', family='Arial Black')
                    ),
                    xaxis=dict(
                        title=dict(text='<b>Hora del Día</b>', font=dict(size=12, color='#475569')),
                        tickfont=dict(size=10, color='#64748b'),
                        showgrid=False,
                        showline=True,
                        linewidth=2,
                        linecolor='#cbd5e1',
                        tickangle=0 if num_bars <= 10 else -45
                    ),
                    yaxis=dict(
                        title=dict(text='<b>Monto (Q)</b>', font=dict(size=12, color='#475569')),
                        tickfont=dict(size=10, color='#64748b'),
                        showgrid=True,
                        gridwidth=1,
                        gridcolor='#e2e8f0',
                        showline=True,
                        linewidth=2,
                        linecolor='#cbd5e1',
                        tickformat=',.0f',
                        tickprefix='Q'
                    ),
                    plot_bgcolor='#ffffff',
                    paper_bgcolor='#f8fafc',
                    margin=dict(l=80, r=40, t=80, b=80),
                    hovermode='x unified',
                    hoverlabel=dict(bgcolor='white'),
                    font=dict(family='Arial', size=11, color='#1e293b'),
                )
            
            # ==========================================
            # GRÁFICA DE PASTEL CON PLOTLY
            # ==========================================
            elif chart_type == 'pie':
                # Filtrar valores pequeños
                total = sum(values)
                filtered_data = []
                otros_valor = 0
                
                for label, value in zip(labels, values):
                    porcentaje = (value / total * 100) if total > 0 else 0
                    if porcentaje >= 3:
                        filtered_data.append({'label': label.title(), 'value': value})
                    else:
                        otros_valor += value
                
                if otros_valor > 0:
                    filtered_data.append({'label': 'Otros', 'value': otros_valor})
                
                filtered_labels = [d['label'] for d in filtered_data]
                filtered_values = [d['value'] for d in filtered_data]
                
                # Determinar el segmento a destacar (el más grande)
                max_index = filtered_values.index(max(filtered_values))
                pull_values = [0.1 if i == max_index else 0 for i in range(len(filtered_values))]
                
                fig = go.Figure(data=[
                    go.Pie(
                        labels=filtered_labels,
                        values=filtered_values,
                        marker=dict(
                            colors=colors_palette[:len(filtered_values)],
                            line=dict(color='white', width=3)
                        ),
                        pull=pull_values,
                        textinfo='label+percent',
                        textfont=dict(size=11, color='white', family='Arial Black'),
                        hovertemplate='<b>%{label}</b><br>Monto: Q%{value:,.2f}<br>Porcentaje: %{percent}<extra></extra>',
                        hoverlabel=dict(
                            bgcolor='white',
                            font_size=12,
                            font_family='Arial'
                        ),
                        hole=0.3,  # Donut chart (más moderno)
                    )
                ])
                
                # Configurar layout
                fig.update_layout(
                    title=dict(
                        text=f'<b>{title}</b>',
                        x=0.5,
                        y=0.98,
                        xanchor='center',
                        yanchor='top',
                        font=dict(size=16, color='#1e293b', family='Arial Black')
                    ),
                    showlegend=True,
                    legend=dict(
                        orientation='v',
                        yanchor='middle',
                        y=0.5,
                        xanchor='left',
                        x=1.02,
                        font=dict(size=10, color='#1e293b'),
                        bgcolor='rgba(255,255,255,0.9)',
                        bordercolor='#cbd5e1',
                        borderwidth=1
                    ),
                    plot_bgcolor='#ffffff',
                    paper_bgcolor='#f8fafc',
                    margin=dict(l=20, r=150, t=80, b=20),
                    font=dict(family='Arial', size=11, color='#1e293b'),
                )
                
                # Agregar anotación en el centro del donut
                fig.add_annotation(
                    text=f'<b>Total</b><br>Q{total:,.0f}',
                    x=0.5, y=0.5,
                    font=dict(size=14, color='#1e293b', family='Arial Black'),
                    showarrow=False,
                    xref='paper',
                    yref='paper'
                )
            
            # ==========================================
            # GRÁFICA DE LÍNEA CON PLOTLY
            # ==========================================
            elif chart_type == 'line':
                fig = go.Figure()
                
                # Línea principal con área sombreada
                fig.add_trace(go.Scatter(
                    x=labels,
                    y=values,
                    mode='lines+markers+text',
                    name='Ventas',
                    line=dict(color='#10b981', width=4, shape='spline'),
                    marker=dict(
                        size=10,
                        color='#059669',
                        line=dict(color='white', width=3)
                    ),
                    text=[f'{v:,.0f}' for v in values],
                    textposition='top center',
                    textfont=dict(size=10, color='#1e293b', family='Arial Black'),
                    fill='tozeroy',
                    fillcolor='rgba(16, 185, 129, 0.2)',
                    hovertemplate='<b>%{x}</b><br>Cantidad: %{y:,.0f}<extra></extra>',
                    hoverlabel=dict(
                        bgcolor='white',
                        font_size=12,
                        font_family='Arial'
                    )
                ))
                
                # Configurar layout
                fig.update_layout(
                    title=dict(
                        text=f'<b>{title}</b>',
                        x=0.02,
                        y=0.98,
                        xanchor='left',
                        yanchor='top',
                        font=dict(size=16, color='#1e293b', family='Arial Black')
                    ),
                    xaxis=dict(
                        title=dict(text='<b>Período</b>', font=dict(size=12, color='#475569')),
                        tickfont=dict(size=10, color='#64748b'),
                        showgrid=True,
                        gridwidth=1,
                        gridcolor='#e2e8f0',
                        showline=True,
                        linewidth=2,
                        linecolor='#cbd5e1',
                        tickangle=0 if len(labels) <= 10 else -45
                    ),
                    yaxis=dict(
                        title=dict(text='<b>Cantidad</b>', font=dict(size=12, color='#475569')),
                        tickfont=dict(size=10, color='#64748b'),
                        showgrid=True,
                        gridwidth=1,
                        gridcolor='#e2e8f0',
                        showline=True,
                        linewidth=2,
                        linecolor='#cbd5e1',
                        tickformat=',.0f'
                    ),
                    plot_bgcolor='#ffffff',
                    paper_bgcolor='#f8fafc',
                    margin=dict(l=80, r=40, t=80, b=80),
                    hovermode='x unified',
                    showlegend=False,
                    font=dict(family='Arial', size=11, color='#1e293b'),
                )
            
            # ==========================================
            # EXPORTAR A IMAGEN ESTÁTICA
            # ==========================================
            
            # Calcular dimensiones en píxeles (más alta calidad)
            width_px = int(width / inch * 150)  # 150 DPI
            height_px = int(height / inch * 150)
            
            # Configurar engine de exportación con manejo de errores mejorado
            try:
                # Intentar exportar con kaleido
                img_bytes = fig.to_image(
                    format='png',
                    width=width_px,
                    height=height_px,
                    scale=2,  # Factor de escala para mayor nitidez
                    engine='kaleido'
                )
            except Exception as export_error:
                print(f"⚠️ Error con kaleido, intentando método alternativo: {export_error}")
                # Fallback: usar método alternativo sin especificar engine
                img_bytes = fig.to_image(
                    format='png',
                    width=width_px,
                    height=height_px,
                    scale=1.5
                )
            
            # Crear buffer de imagen
            img_buffer = BytesIO(img_bytes)
            img_buffer.seek(0)
            
            # Agregar al PDF
            img = Image(img_buffer, width=width, height=height)
            self.story.append(img)
            self.story.append(Spacer(1, 0.25*inch))
            
            print(f"✅ Gráfica '{title}' generada con éxito usando Plotly")
            
        except Exception as e:
            print(f"❌ Error al generar gráfica {chart_type} con Plotly: {str(e)}")
            import traceback
            traceback.print_exc()
            self.add_paragraph(f"<i>Gráfica '{title}' no disponible</i>")

    def add_table(self, data, col_widths=None, style='simple'):
        """Agrega tabla con estilo moderno al PDF"""
        from reportlab.platypus import Table, TableStyle
        from reportlab.lib import colors
        
        if style == 'colored':
            table_style = TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4f46e5')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 11),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f3f4f6')),
                ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#d1d5db'))
            ])
        else:
            table_style = TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.grey)
            ])
        
        table = Table(data, colWidths=col_widths)
        table.setStyle(table_style)
        self.story.append(table)
        self.story.append(Spacer(1, 0.15*inch))

    def add_table(self, data, col_widths=None, style='simple'):
        """Agrega tabla con estilo moderno al PDF"""
        from reportlab.platypus import Table, TableStyle
        from reportlab.lib import colors
        
        if style == 'colored':
            table_style = TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4f46e5')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 11),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f3f4f6')),
                ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#d1d5db'))
            ])
        else:
            table_style = TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.grey)
            ])
        
        table = Table(data, colWidths=col_widths)
        table.setStyle(table_style)
        self.story.append(table)
        self.story.append(Spacer(1, 0.15*inch))

    
    def add_spacer(self, height=0.2):
        """Agrega espacio"""
        self.story.append(Spacer(1, height*inch))
    
    def add_summary_box(self, items):
        """Agrega caja de resumen con formato inteligente"""
        data = []
        for label, value in items:
            # Determinar si es valor monetario basándose en palabras clave
            label_upper = label.upper()
            
            # Lista de palabras clave que indican valores monetarios
            money_keywords = ['TOTAL', 'MONTO', 'VALOR', 'PRECIO', 'COSTO', 'INGRESO', 
                            'VENTA', 'PAGO', 'COBRO', 'GANANCIA', 'PERDIDA']
            
            # Lista de palabras clave que indican cantidades/contadores
            count_keywords = ['CANTIDAD', 'NÚMERO', 'TRANSACCIONES', 'VENTAS', 
                            'PRODUCTOS', 'ITEMS', 'CLIENTES', 'PEDIDOS', 'ORDENES']
            
            # Verificar si es un valor monetario
            is_currency = any(keyword in label_upper for keyword in money_keywords)
            
            # Verificar explícitamente si es un contador
            is_counter = any(keyword in label_upper for keyword in count_keywords)
            
            if isinstance(value, (int, float)):
                if is_counter:
                    # Es una cantidad/contador: mostrar sin decimales y sin Q
                    if isinstance(value, float) and value.is_integer():
                        value_str = f"{int(value):,}"
                    else:
                        value_str = f"{value:,}"
                elif is_currency:
                    # Es un valor monetario: mostrar con Q y decimales
                    value_str = f"Q{value:,.2f}"
                else:
                    # Valor numérico sin clasificar: mostrar con formato pero sin Q
                    if isinstance(value, float) and not value.is_integer():
                        value_str = f"{value:,.2f}"
                    else:
                        value_str = f"{int(value) if isinstance(value, float) else value:,}"
            else:
                # Valores no numéricos (texto, fechas, etc.)
                value_str = f"{str(value)}"
            
            data.append([label, value_str])
        
        # Crear tabla con estilo mejorado
        table = Table(data, colWidths=[4*inch, 2*inch])
        table.setStyle(TableStyle([
            # Fondo degradado elegante
            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#fef3c7')),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#92400e')),
            
            # Alineación
            ('ALIGN', (0, 0), (0, -1), 'LEFT'),
            ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            
            # Fuentes
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 11),
            
            # Espaciado
            ('PADDING', (0, 0), (-1, -1), 12),
            ('LEFTPADDING', (0, 0), (0, -1), 15),
            ('RIGHTPADDING', (1, 0), (1, -1), 15),
            
            # Bordes
            ('BOX', (0, 0), (-1, -1), 2, colors.HexColor('#f59e0b')),
            ('LINEBELOW', (0, 0), (-1, -2), 1, colors.HexColor('#fbbf24')),
            
            # Efecto de sombra sutil en la última fila (típicamente el total)
            ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#fde68a')),
        ]))
        
        self.story.append(table)
        self.story.append(Spacer(1, 0.15*inch))
        
    def get_pdf(self):
        """Genera y retorna el PDF"""
        self.doc.build(self.story)
        self.buffer.seek(0)
        self.cleanup_temp_files()
        return self.buffer