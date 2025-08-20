# Sistema de Vuelos - Club de Planeadores

Una aplicación web moderna para registrar y gestionar los vuelos de un club de planeadores, desarrollada con Bootstrap y JavaScript vanilla.

## Características

### 🎯 Funcionalidades Principales

- **Panel de Vuelos Activos**: Visualización en tiempo real de todos los vuelos con su estado actual
- **Creador de Vuelos**: Formulario para crear nuevos vuelos con todos los datos necesarios
- **Gestión de Estados**: Control completo del ciclo de vida de cada vuelo
- **Horarios Manuales**: Posibilidad de establecer horarios específicos para cada etapa
- **Estadísticas en Tiempo Real**: Contador de vuelos totales y completados

### 🚁 Estados de Vuelo

1. **Creado**: Vuelo registrado pero no iniciado
2. **Despegado**: Vuelo en proceso (planeador y remolcador en el aire)
3. **Cortado**: Cable cortado, planeador libre
4. **Aterrizaje Remolcador**: Avión remolcador ha aterrizado
5. **Aterrizaje Planeador**: Vuelo completado

### 🎮 Controles

- **Botones de Estado**: Cada vuelo tiene botones para avanzar a la siguiente etapa
- **Dropdown Manual**: Opción para establecer horarios manualmente
- **Crear y Despegar**: Opción rápida para crear un vuelo y marcarlo como despegado inmediatamente

## Estructura del Proyecto

```
PlanillaZarate 2.0/
├── index.html          # Página principal
├── styles.css          # Estilos personalizados
├── script.js           # Lógica de la aplicación
└── README.md           # Documentación
```

## Instalación y Uso

1. **Descargar los archivos**:
   - Todos los archivos están en la carpeta `PlanillaZarate 2.0`

2. **Abrir la aplicación**:
   - Hacer doble clic en `index.html` para abrir en el navegador
   - O usar un servidor local para desarrollo

3. **Usar la aplicación**:
   - Completar los campos del formulario en el panel derecho
   - Usar "Crear Vuelo" o "Crear y Despegar"
   - Gestionar los vuelos con los botones de estado

## Tecnologías Utilizadas

- **HTML5**: Estructura de la página
- **Bootstrap 5.3**: Framework CSS para diseño responsivo
- **Bootstrap Icons**: Iconografía
- **JavaScript ES6+**: Lógica de la aplicación
- **CSS3**: Estilos personalizados y animaciones

## Datos de Ejemplo

La aplicación incluye datos de ejemplo:

### Pilotos
- Juan Pérez
- María García
- Carlos López
- Ana Martín
- Luis Rodríguez

### Planeadores
- LV-ABC - ASK 21
- LV-DEF - DG 1000
- LV-GHI - Blanik L-13
- LV-JKL - Ka 8
- LV-MNO - Discus 2c

### Aviones Remolcadores
- LV-XYZ - Piper Super Cub
- LV-UVW - Cessna 150
- LV-RST - Citabria

### Pilotos Remolcadores
- Roberto Silva
- Daniel Torres
- Miguel Fernández
- Jorge Castro

## Características Técnicas

### Responsive Design
- Optimizada para dispositivos móviles, tablets y desktop
- Interfaz adaptable que funciona en pantallas de cualquier tamaño

### Animaciones y UX
- Animaciones suaves para transiciones
- Notificaciones toast para feedback del usuario
- Estados visuales claros con colores diferenciados
- Reloj en tiempo real en la cabecera

### Persistencia de Datos
- Los datos se mantienen en memoria durante la sesión
- Se incluye un vuelo de ejemplo que se carga automáticamente

## Personalización

### Modificar Datos
Editar el archivo `script.js` para cambiar:
- Lista de pilotos
- Matriculas de planeadores
- Aviones remolcadores
- Pilotos remolcadores

### Estilos
Modificar `styles.css` para personalizar:
- Colores del esquema
- Tipografía
- Espaciados
- Animaciones

### Funcionalidades
Extender `script.js` para agregar:
- Persistencia en localStorage/base de datos
- Reportes y estadísticas avanzadas
- Integración con APIs externas
- Notificaciones push

## Navegadores Compatibles

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

## Soporte

Para reportar problemas o sugerir mejoras, crear un issue en el repositorio del proyecto.
