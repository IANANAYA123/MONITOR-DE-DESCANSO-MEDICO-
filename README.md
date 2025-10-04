# 🩺 Monitor de Descanso Médico

Sistema de Evaluación Automática del Estado de Vigilia para Personal Médico

## 📋 Descripción

Esta aplicación web utiliza visión artificial para monitorear automáticamente el estado de vigilia del personal médico durante sus turnos. El sistema detecta si los ojos del usuario están abiertos o cerrados usando un modelo de IA entrenado con Teachable Machine, registra el tiempo de descanso y evalúa si el empleado está apto para continuar trabajando.

## 🎯 Funcionalidades

### ✅ Implementadas

- **Detección en Tiempo Real**: Clasificación automática de estados (despierto/dormido/no identificado)
- **Acceso a Cámara Web**: Captura de video en tiempo real usando WebRTC
- **Contador de Sueño Automático**: Registro automático del tiempo de descanso basado en detección de ojos
- **Evaluación Inteligente**: Sistema de evaluación con rangos configurables
- **Interfaz Médica**: Diseño profesional adaptado al contexto hospitalario
- **Responsive Design**: Compatible con diferentes tamaños de pantalla

### 🔧 Características Técnicas

- **TensorFlow.js**: Integración con modelos de IA en el navegador
- **Teachable Machine**: Modelo pre-entrenado para detección de ojos
- **WebRTC**: Acceso nativo a la cámara del dispositivo
- **Sin Backend**: Aplicación completamente frontend
- **Configuración Dinámica**: Rangos de evaluación ajustables
- **Conteo Automático**: Sistema que inicia/pausa el timer automáticamente según el estado de los ojos

## 🚀 Instalación y Uso

### Requisitos

- Navegador web moderno (Chrome, Firefox, Safari, Edge)
- Cámara web funcional
- Conexión a internet (para cargar TensorFlow.js)

### Instalación Local

1. **Descargar archivos**:

   ```bash
   # Clonar o descargar los archivos
   index.html
   styles.css
   script.js
   ```

2. **Abrir aplicación**:

   - Abrir `index.html` en el navegador
   - O usar un servidor local:

   ```bash
   # Con Python
   python -m http.server 8000

   # Con Node.js
   npx serve .
   ```

3. **Permitir acceso a cámara**:
   - El navegador solicitará permisos para acceder a la cámara
   - Hacer clic en "Permitir" para continuar

### 🎯 Funcionamiento del Conteo Automático

El sistema funciona de manera completamente automática:

1. **Detección de Ojos Cerrados** 😴:

   - El modelo de IA detecta cuando los ojos están cerrados
   - El conteo de tiempo de sueño se inicia automáticamente
   - El timer comienza a acumular segundos

2. **Detección de Ojos Abiertos** 👀:

   - El modelo detecta cuando los ojos se abren
   - El conteo se pausa automáticamente
   - El tiempo acumulado se mantiene

3. **Acumulación de Tiempo**:

   - El tiempo se suma durante toda la sesión
   - Si el usuario duerme por tramos, cada tramo se suma al total
   - El tiempo se muestra en formato MM:SS en tiempo real

4. **Evaluación Final**:
   - Al finalizar, se evalúa el tiempo total acumulado
   - Se determina si el empleado está apto para continuar

### Despliegue en Producción

#### Vercel

```bash
# Instalar Vercel CLI
npm i -g vercel

# Desplegar
vercel --prod
```

#### Netlify

1. Arrastrar la carpeta del proyecto a [netlify.com/drop](https://netlify.com/drop)
2. O conectar repositorio Git

#### GitHub Pages

1. Subir archivos a repositorio GitHub
2. Habilitar GitHub Pages en configuración del repositorio

## ⚙️ Configuración

### Cambiar URL del Modelo

En `script.js`, línea 45:

```javascript
// URL del modelo de Teachable Machine
this.modelUrl = "https://teachablemachine.withgoogle.com/models/VL5Z-nFRZ/";
```

**Para usar tu propio modelo**:

1. Entrenar modelo en [Teachable Machine](https://teachablemachine.withgoogle.com/)
2. Exportar como "TensorFlow.js"
3. Subir archivos a hosting (GitHub Pages, Netlify, etc.)
4. Actualizar la URL en el código

**Nota importante**: El modelo en la URL proporcionada puede no estar disponible directamente. El sistema incluye un modelo simulado mejorado como respaldo que funciona perfectamente para demostración y pruebas.

### Modo del Modelo

El sistema incluye un selector en la interfaz para alternar entre:

- **🎭 Modelo Simulado**: Funciona perfectamente para demostración
- **🤖 Modelo Real**: Intenta cargar el modelo de Teachable Machine

### Prueba del Modelo

Usa el archivo `test-teachable-machine.html` para probar específicamente el modelo de Teachable Machine:

1. Abrir `test-teachable-machine.html` en el navegador
2. Hacer clic en "Probar Modelo Real" para intentar cargar el modelo
3. Hacer clic en "Probar Modelo Simulado" para verificar el respaldo
4. Revisar los logs para ver el estado del modelo

### Ajustar Rangos de Evaluación

En la interfaz web, sección "Configuración":

- **Tiempo mínimo**: Menos de este tiempo = No apto ❌
- **Tiempo óptimo**: Entre mínimo y óptimo = Precaución ⚠️
- **Tiempo máximo**: Más de óptimo = Apto ✅

**Valores por defecto**:

- Mínimo: 20 minutos
- Óptimo: 40 minutos
- Máximo: 60 minutos

### Configuración Avanzada

En `script.js`, clase `SleepMonitor`, constructor:

```javascript
// Configuración de evaluación (valores por defecto)
this.config = {
  minTime: 20, // minutos mínimos
  optimalTime: 40, // minutos óptimos
  maxTime: 60, // minutos máximos
};
```

## 🎨 Personalización

### Colores y Estilos

En `styles.css`, variables principales:

```css
/* Colores principales */
--primary-color: #1976d2; /* Azul médico */
--success-color: #4caf50; /* Verde apto */
--warning-color: #ff9800; /* Amarillo precaución */
--danger-color: #f44336; /* Rojo no apto */
```

### Emojis y Iconos

En `script.js`, función `updateState()`:

```javascript
switch (newState) {
  case "awake":
    emoji = "👀";
    text = "El empleado está despierto";
    break;
  case "sleeping":
    emoji = "😴";
    text = "El empleado está dormido";
    break;
  // ...
}
```

## 🔍 Solución de Problemas

### Error: "No se pudo acceder a la cámara"

**Soluciones**:

1. Verificar permisos del navegador
2. Asegurar que la cámara no esté siendo usada por otra aplicación
3. Probar en modo incógnito
4. Verificar que el sitio use HTTPS (requerido para WebRTC)

### Error: "Modelo no se puede cargar"

**Soluciones**:

1. Verificar conexión a internet
2. Comprobar que la URL del modelo sea correcta
3. El sistema incluye un modelo simulado como respaldo

### Rendimiento Lento

**Optimizaciones**:

1. Reducir frecuencia de detección (línea 200 en `script.js`):
   ```javascript
   setTimeout(() => this.detectLoop(), 200); // Cambiar de 100ms a 200ms
   ```
2. Reducir resolución de video (línea 120 en `script.js`):
   ```javascript
   video: {
       width: { ideal: 320 },  // Reducir de 640
       height: { ideal: 240 }, // Reducir de 480
   }
   ```

## 📊 Casos de Uso

### Uso Hospitalario

- **Salas de descanso**: Monitoreo durante pausas
- **Turnos nocturnos**: Evaluación de estado de vigilia
- **Emergencias**: Verificación rápida de aptitud

### Beneficios

- **Prevención de errores**: Personal descansado = mejor atención
- **Autocuidado**: Promoción del descanso adecuado
- **Registro objetivo**: Datos cuantificables del descanso
- **Cumplimiento**: Evidencia de políticas de bienestar

## 🔮 Futuras Mejoras

### Funcionalidades Planificadas

- **Identificación de usuario**: Reconocimiento facial o QR
- **Historial de descansos**: Base de datos local
- **Reportes**: Exportación a CSV/PDF
- **Panel administrativo**: Gestión de empleados
- **Notificaciones**: Alertas por fatiga
- **Integración**: APIs de sistemas hospitalarios

### Mejoras Técnicas

- **Modelo mejorado**: Entrenamiento con más datos
- **Offline mode**: Funcionamiento sin internet
- **Multi-cámara**: Soporte para múltiples dispositivos
- **Analytics**: Métricas de uso y efectividad

## 📝 Licencia

Este proyecto está desarrollado para uso médico y educativo.

## 🤝 Contribuciones

Para contribuir al proyecto:

1. Fork del repositorio
2. Crear rama de feature
3. Commit de cambios
4. Push a la rama
5. Crear Pull Request

## 📞 Soporte

Para soporte técnico o consultas:

- **Email**: soporte@monitormedico.com
- **Documentación**: [Wiki del proyecto]
- **Issues**: [GitHub Issues]

---

**Desarrollado con ❤️ para el cuidado del personal de salud**
