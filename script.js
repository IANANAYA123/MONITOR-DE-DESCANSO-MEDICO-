/**
 * 🩺 Monitor de Descanso Médico
 * Sistema de Evaluación Automática del Estado de Vigilia
 *
 * Funcionalidades:
 * - Carga modelo de Teachable Machine para detección de ojos
 * - Acceso a cámara web en tiempo real
 * - Clasificación automática de estados (despierto/dormido)
 * - Contador de tiempo de sueño
 * - Evaluación final con rangos configurables
 */

class SleepMonitor {
  constructor() {
    // Elementos del DOM
    this.video = document.getElementById("video");
    this.canvas = document.getElementById("canvas");
    this.statusEmoji = document.getElementById("statusEmoji");
    this.statusText = document.getElementById("statusText");
    this.statusIcon = document.getElementById("statusIcon");
    this.statusLabel = document.getElementById("statusLabel");
    this.timerValue = document.getElementById("timerValue");
    this.evaluationResult = document.getElementById("evaluationResult");
    this.loadingOverlay = document.getElementById("loadingOverlay");

    // Sistema de audio
    this.audioSystem = new AudioSystem();

    // Registration elements
    this.registrationScreen = document.getElementById("registrationScreen");
    this.mainApplication = document.getElementById("mainApplication");
    this.registrationForm = document.getElementById("registrationForm");
    this.employeeInfo = document.getElementById("employeeInfo");

    // Botones
    this.startBtn = document.getElementById("startBtn");
    this.pauseBtn = document.getElementById("pauseBtn");
    this.resetBtn = document.getElementById("resetBtn");
    this.evaluateBtn = document.getElementById("evaluateBtn");

    // Configuración
    this.minTimeInput = document.getElementById("minTime");
    this.optimalTimeInput = document.getElementById("optimalTime");
    this.maxTimeInput = document.getElementById("maxTime");
    this.modelModeSelect = document.getElementById("modelMode");

    // Variables de estado
    this.model = null;
    this.isDetecting = false;
    this.currentState = "unknown"; // 'awake', 'sleeping', 'unknown'
    this.sleepTime = 0; // en segundos
    this.timerInterval = null;
    this.isTimerRunning = false;
    this.lastSleepStart = null;

    // Employee data
    this.employeeData = {
      name: "",
      position: "",
      shift: "",
    };

    // Configuración de evaluación (valores por defecto)
    this.config = {
      minTime: 20, // minutos mínimos
      optimalTime: 40, // minutos óptimos
      maxTime: 60, // minutos máximos
    };

    // URL del modelo de Teachable Machine
    this.modelUrl = "https://teachablemachine.withgoogle.com/models/VL5Z-nFRZ/";

    // Formspree endpoint
    this.formspreeEndpoint = "https://formspree.io/f/xpwywkwl";

    this.init();
  }

  /**
   * Inicializa la aplicación
   */
  async init() {
    try {
      console.log("🩺 Iniciando Monitor de Descanso Médico...");

      // Configurar event listeners
      this.setupEventListeners();

      // Mostrar pantalla de registro inicial
      this.showRegistrationScreen();

      console.log("✅ Aplicación inicializada correctamente");
    } catch (error) {
      console.error("❌ Error al inicializar:", error);
      this.showError("Error al inicializar la aplicación: " + error.message);
    }
  }

  /**
   * Configura los event listeners
   */
  setupEventListeners() {
    // Botones de control del timer
    this.startBtn.addEventListener("click", () => this.startTimer());
    this.pauseBtn.addEventListener("click", () => this.pauseTimer());
    this.resetBtn.addEventListener("click", () => this.resetTimer());
    this.evaluateBtn.addEventListener("click", () => this.evaluateSleep());

    // Configuración
    this.minTimeInput.addEventListener("change", (e) => {
      this.config.minTime = parseInt(e.target.value);
    });
    this.optimalTimeInput.addEventListener("change", (e) => {
      this.config.optimalTime = parseInt(e.target.value);
    });
    this.maxTimeInput.addEventListener("change", (e) => {
      this.config.maxTime = parseInt(e.target.value);
    });
    this.modelModeSelect.addEventListener("change", (e) => {
      this.switchModelMode(e.target.value);
    });

    // Registration form
    this.registrationForm.addEventListener("submit", (e) => {
      this.handleRegistrationSubmit(e);
    });

    // Observer para detectar cambios en el resultado de evaluación
    this.setupEvaluationResultObserver();
  }

  /**
   * Configura un observer para detectar cambios en el resultado de evaluación
   */
  setupEvaluationResultObserver() {
    // Observer para detectar cambios en el texto del resultado
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' || mutation.type === 'characterData') {
          const resultTitle = document.getElementById("resultTitle");
          if (resultTitle && resultTitle.textContent) {
            // Reproducir audio basado en el texto del resultado
            this.audioSystem.playAudioForStatusText(resultTitle.textContent);
          }
        }
      });
    });

    // Observar cambios en el elemento de resultado de evaluación
    observer.observe(this.evaluationResult, {
      childList: true,
      subtree: true,
      characterData: true
    });

    console.log("🔊 Observer de audio configurado para resultado de evaluación");
  }

  /**
   * Muestra la pantalla de registro inicial
   */
  showRegistrationScreen() {
    this.registrationScreen.style.display = "flex";
    this.mainApplication.style.display = "none";
    console.log("📋 Mostrando pantalla de registro inicial");
  }

  /**
   * Oculta la pantalla de registro y muestra la aplicación principal
   */
  async showMainApplication() {
    this.registrationScreen.style.display = "none";
    this.mainApplication.style.display = "block";

    // Mostrar información del empleado
    this.displayEmployeeInfo();

    // Inicializar el sistema de monitoreo
    await this.initializeMonitoring();

    console.log("🚀 Aplicación principal iniciada");
  }

  /**
   * Muestra la información del empleado en el header
   */
  displayEmployeeInfo() {
    const shiftEmoji = this.employeeData.shift === "nocturno" ? "🌙" : "🌅";
    const shiftText =
      this.employeeData.shift === "nocturno" ? "Nocturno" : "Diurno";

    this.employeeInfo.innerHTML = `
      <h3>👤 Información del Empleado</h3>
      <div class="employee-details">
        <div class="employee-detail">
          <span>👤</span>
          <span><strong>${this.employeeData.name}</strong></span>
        </div>
        <div class="employee-detail">
          <span>🩺</span>
          <span>${this.employeeData.position}</span>
        </div>
        <div class="employee-detail">
          <span>${shiftEmoji}</span>
          <span>Turno ${shiftText}</span>
        </div>
      </div>
    `;
  }

  /**
   * Inicializa el sistema de monitoreo después del registro
   */
  async initializeMonitoring() {
    try {
      console.log("🔄 Inicializando sistema de monitoreo...");

      // Cargar modelo de IA
      await this.loadModel();

      // Inicializar cámara
      await this.initCamera();

      // Ocultar loading
      this.hideLoading();

      console.log("✅ Sistema de monitoreo inicializado correctamente");
    } catch (error) {
      console.error("❌ Error al inicializar monitoreo:", error);
      this.showError(
        "Error al inicializar el sistema de monitoreo: " + error.message
      );
    }
  }

  /**
   * Maneja el envío del formulario de registro
   */
  handleRegistrationSubmit(event) {
    event.preventDefault();

    const formData = new FormData(this.registrationForm);

    // Validar datos
    const name = formData.get("employeeName").trim();
    const position = formData.get("employeePosition").trim();
    const shift = formData.get("workShift");

    if (!name || !position || !shift) {
      alert("Por favor, complete todos los campos obligatorios.");
      return;
    }

    // Guardar datos del empleado
    this.employeeData = {
      name: name,
      position: position,
      shift: shift,
    };

    console.log("✅ Datos del empleado registrados:", this.employeeData);

    // Continuar a la aplicación principal
    this.showMainApplication();
  }

  /**
   * Envía el informe automáticamente al finalizar el monitoreo
   */
  async sendReport(evaluationData) {
    try {
      console.log("📧 Enviando informe automáticamente...");

      const sleepMinutes = Math.floor(this.sleepTime / 60);
      const sleepSeconds = this.sleepTime % 60;
      const timeFormatted = `${sleepMinutes}:${sleepSeconds
        .toString()
        .padStart(2, "0")}`;

      const reportData = {
        subject: "Informe de Descanso del Personal Médico",
        message: `
INFORME DE DESCANSO DEL PERSONAL MÉDICO

Datos del Empleado:
• Nombre: ${this.employeeData.name}
• Cargo: ${this.employeeData.position}
• Turno: ${this.employeeData.shift === "nocturno" ? "Nocturno 🌙" : "Diurno 🌅"}

Datos del Monitoreo:
• Tiempo dormido: ${timeFormatted} minutos
• Evaluación: ${evaluationData.title} ${evaluationData.icon}
• Recomendación: ${evaluationData.recommendation}

Fecha y Hora: ${new Date().toLocaleString()}

Este informe ha sido generado automáticamente por el sistema de monitoreo de descanso del personal médico.
        `.trim(),
      };

      const response = await fetch(this.formspreeEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reportData),
      });

      if (response.ok) {
        console.log("✅ Informe enviado exitosamente");
        this.showSuccessMessage("✅ Informe enviado con éxito");
      } else {
        throw new Error("Error en el envío del informe");
      }
    } catch (error) {
      console.error("❌ Error al enviar informe:", error);
      this.showSuccessMessage(
        "⚠️ Error al enviar informe, pero la evaluación se completó"
      );
    }
  }

  /**
   * Muestra mensaje de éxito
   */
  showSuccessMessage(message) {
    const successDiv = document.createElement("div");
    successDiv.className = "success-message";
    successDiv.textContent = message;

    document.body.appendChild(successDiv);

    // Remover después de 5 segundos
    setTimeout(() => {
      if (successDiv.parentNode) {
        successDiv.parentNode.removeChild(successDiv);
      }
    }, 5000);
  }

  /**
   * Cambia el modo del modelo (simulado vs real)
   */
  async switchModelMode(mode) {
    console.log(`🔄 Cambiando a modo: ${mode}`);

    // Pausar detección actual
    this.isDetecting = false;

    try {
      if (mode === "real") {
        console.log("🤖 Intentando cargar modelo real de Teachable Machine...");
        this.model = await this.tryLoadTeachableMachineModel();
        console.log("✅ Modelo real cargado exitosamente");
      } else {
        console.log("🎭 Cambiando a modelo simulado...");
        this.model = this.createEnhancedSimulatedModel();
        console.log("✅ Modelo simulado activado");
      }

      // Reiniciar detección
      this.startDetection();
    } catch (error) {
      console.error("❌ Error al cambiar modo del modelo:", error);
      console.log("🔄 Volviendo a modelo simulado...");
      this.model = this.createEnhancedSimulatedModel();
      this.modelModeSelect.value = "simulated";
      this.startDetection();
    }
  }

  /**
   * Intenta cargar el modelo de Teachable Machine usando múltiples métodos
   */
  async tryLoadTeachableMachineModel() {
    const possibleUrls = [
      this.modelUrl + "model.json",
      this.modelUrl + "model.json?version=1",
      this.modelUrl.replace(/\/$/, "") + "/model.json",
      // URLs alternativas comunes de Teachable Machine
      "https://storage.googleapis.com/tm-model/" +
        this.modelUrl.split("/").pop() +
        "/model.json",
    ];

    for (const url of possibleUrls) {
      try {
        console.log("🔄 Intentando cargar desde:", url);
        const model = await tf.loadLayersModel(url);
        console.log("✅ Modelo cargado exitosamente desde:", url);
        return model;
      } catch (error) {
        console.log("❌ Falló carga desde:", url, error.message);
        continue;
      }
    }

    throw new Error("No se pudo cargar el modelo desde ninguna URL");
  }

  /**
   * Carga el modelo de Teachable Machine
   */
  async loadModel() {
    try {
      console.log("🔄 Cargando modelo de IA desde Teachable Machine...");
      this.showLoading("Cargando modelo de IA...");

      // Intentar cargar el modelo usando múltiples métodos
      this.model = await this.tryLoadTeachableMachineModel();

      console.log("✅ Modelo de Teachable Machine cargado exitosamente");
    } catch (error) {
      console.error(
        "❌ Error al cargar el modelo de Teachable Machine:",
        error
      );

      // Crear un modelo simulado más realista para demostración
      console.log("🔄 Creando modelo simulado mejorado para demostración...");
      this.model = this.createEnhancedSimulatedModel();

      // Mostrar información sobre el modelo simulado
      console.log("📋 Usando modelo simulado - Para usar el modelo real:");
      console.log(
        "   1. Exporta tu modelo desde Teachable Machine como 'TensorFlow.js'"
      );
      console.log("   2. Sube los archivos a un servidor web");
      console.log("   3. Actualiza la URL en el código");
    }
  }

  /**
   * Crea un modelo simulado mejorado para demostración
   */
  createEnhancedSimulatedModel() {
    let consecutiveSleepFrames = 0;
    let consecutiveAwakeFrames = 0;

    return {
      predict: async (input) => {
        // Simular predicciones más realistas basadas en patrones
        const random = Math.random();
        let predictions;

        // Simular comportamiento más realista
        if (random < 0.3) {
          // 30% probabilidad de ojos cerrados (simulando sueño)
          consecutiveSleepFrames++;
          consecutiveAwakeFrames = 0;

          // Aumentar probabilidad de sueño si hay frames consecutivos
          const sleepProb = Math.min(0.9, 0.6 + consecutiveSleepFrames * 0.1);
          predictions = [[0.1, sleepProb, 1 - sleepProb - 0.1]]; // [abiertos, cerrados, indefinido]
        } else if (random < 0.7) {
          // 40% probabilidad de ojos abiertos (simulando despierto)
          consecutiveAwakeFrames++;
          consecutiveSleepFrames = 0;

          // Aumentar probabilidad de despierto si hay frames consecutivos
          const awakeProb = Math.min(0.9, 0.6 + consecutiveAwakeFrames * 0.1);
          predictions = [[awakeProb, 0.1, 1 - awakeProb - 0.1]];
        } else {
          // 30% probabilidad de indefinido (simulando transiciones)
          consecutiveSleepFrames = 0;
          consecutiveAwakeFrames = 0;
          predictions = [[0.2, 0.2, 0.6]];
        }

        return tf.tensor(predictions);
      },
    };
  }

  /**
   * Crea un modelo simulado básico para demostración (versión anterior)
   */
  createSimulatedModel() {
    return {
      predict: async (input) => {
        // Simular predicciones aleatorias para demostración
        const random = Math.random();
        let predictions;

        if (random < 0.4) {
          // 40% probabilidad de ojos cerrados
          predictions = [[0.1, 0.8, 0.1]]; // [abiertos, cerrados, indefinido]
        } else if (random < 0.8) {
          // 40% probabilidad de ojos abiertos
          predictions = [[0.8, 0.1, 0.1]];
        } else {
          // 20% probabilidad de indefinido
          predictions = [[0.1, 0.1, 0.8]];
        }

        return tf.tensor(predictions);
      },
    };
  }

  /**
   * Inicializa la cámara web
   */
  async initCamera() {
    try {
      console.log("📹 Inicializando cámara...");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
      });

      this.video.srcObject = stream;

      // Esperar a que el video esté listo
      await new Promise((resolve) => {
        this.video.onloadedmetadata = resolve;
      });

      console.log("✅ Cámara inicializada correctamente");

      // Iniciar detección
      this.startDetection();

      // Inicializar sistema de conteo automático
      this.initializeAutomaticSleepTracking();
    } catch (error) {
      console.error("❌ Error al acceder a la cámara:", error);
      this.showError("No se pudo acceder a la cámara. Verifique los permisos.");
    }
  }

  /**
   * Inicializa el sistema de conteo automático de sueño
   */
  initializeAutomaticSleepTracking() {
    console.log("🔄 Inicializando sistema de conteo automático de sueño...");

    // Mostrar mensaje informativo en la UI
    this.statusText.textContent = "Sistema listo - Conteo automático activado";

    // Log de estado inicial
    console.log("✅ Sistema de conteo automático inicializado");
    console.log("📋 Instrucciones:");
    console.log(
      "   - El conteo se iniciará automáticamente al detectar ojos cerrados"
    );
    console.log(
      "   - El conteo se pausará automáticamente al detectar ojos abiertos"
    );
    console.log("   - El tiempo se acumula durante toda la sesión");
  }

  /**
   * Inicia la detección en tiempo real
   */
  startDetection() {
    if (this.isDetecting) return;

    this.isDetecting = true;
    console.log("🔍 Iniciando detección en tiempo real...");

    this.detectLoop();
  }

  /**
   * Loop principal de detección
   */
  async detectLoop() {
    if (!this.isDetecting) return;

    try {
      // Capturar frame del video
      const ctx = this.canvas.getContext("2d");
      this.canvas.width = this.video.videoWidth;
      this.canvas.height = this.video.videoHeight;
      ctx.drawImage(this.video, 0, 0);

      // Obtener imagen como tensor
      const imageTensor = tf.browser
        .fromPixels(this.canvas)
        .resizeNearestNeighbor([224, 224])
        .expandDims(0)
        .div(255.0);

      // Realizar predicción
      const predictions = await this.model.predict(imageTensor);
      const predictionArray = await predictions.data();

      // Interpretar resultados
      const [openProb, closedProb, unknownProb] = predictionArray;

      // Determinar estado basado en las probabilidades
      let newState;
      if (closedProb > 0.6) {
        newState = "sleeping";
      } else if (openProb > 0.6) {
        newState = "awake";
      } else {
        newState = "unknown";
      }

      // Actualizar estado si cambió
      if (newState !== this.currentState) {
        this.updateState(newState);
      }

      // Limpiar tensores
      imageTensor.dispose();
      predictions.dispose();
    } catch (error) {
      console.error("❌ Error en detección:", error);
    }

    // Continuar loop
    setTimeout(() => this.detectLoop(), 100); // 10 FPS
  }

  /**
   * Actualiza el estado del usuario
   */
  updateState(newState) {
    this.currentState = newState;

    let emoji, text, icon, label;

    switch (newState) {
      case "awake":
        emoji = "👀";
        text = "El empleado está despierto";
        icon = "👀";
        label = "Despierto";
        break;
      case "sleeping":
        emoji = "😴";
        text = "El empleado está dormido";
        icon = "😴";
        label = "Dormido";
        break;
      default:
        emoji = "🤔";
        text = "Estado no identificado";
        icon = "🤔";
        label = "No identificado";
    }

    // Actualizar UI
    this.statusEmoji.textContent = emoji;
    this.statusText.textContent = text;
    this.statusIcon.textContent = icon;
    this.statusLabel.textContent = label;

    // Manejar timer de sueño
    this.handleSleepTimer(newState);

    console.log(`🔄 Estado actualizado: ${newState}`);
  }

  /**
   * Maneja el timer de sueño basado en el estado
   */
  handleSleepTimer(state) {
    if (state === "sleeping" && !this.isTimerRunning) {
      // Iniciar conteo automático cuando se detectan ojos cerrados
      this.startAutomaticTimer();
      this.lastSleepStart = Date.now();
    } else if (state !== "sleeping" && this.isTimerRunning) {
      // Pausar timer si estaba corriendo cuando se abren los ojos
      this.pauseAutomaticTimer();
    }
  }

  /**
   * Inicia el timer automático de sueño (sin botones manuales)
   */
  startAutomaticTimer() {
    if (this.isTimerRunning) return;

    this.isTimerRunning = true;
    console.log("😴 Iniciando conteo automático de sueño...");

    this.timerInterval = setInterval(() => {
      if (this.currentState === "sleeping") {
        this.sleepTime += 1;
        this.updateTimerDisplay();
      }
    }, 1000);
  }

  /**
   * Pausa el timer automático de sueño
   */
  pauseAutomaticTimer() {
    if (!this.isTimerRunning) return;

    this.isTimerRunning = false;
    console.log("👀 Pausando conteo automático de sueño...");

    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /**
   * Inicia el timer de sueño (función manual original)
   */
  startTimer() {
    if (this.isTimerRunning) return;

    this.isTimerRunning = true;
    this.startBtn.disabled = true;
    this.pauseBtn.disabled = false;

    this.timerInterval = setInterval(() => {
      if (this.currentState === "sleeping") {
        this.sleepTime += 1;
        this.updateTimerDisplay();
      }
    }, 1000);

    console.log("▶️ Timer manual iniciado");
  }

  /**
   * Pausa el timer de sueño (función manual original)
   */
  pauseTimer() {
    if (!this.isTimerRunning) return;

    this.isTimerRunning = false;
    this.startBtn.disabled = false;
    this.pauseBtn.disabled = true;

    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    console.log("⏸️ Timer manual pausado");
  }

  /**
   * Reinicia el timer de sueño
   */
  resetTimer() {
    // Pausar cualquier timer activo (automático o manual)
    if (this.isTimerRunning) {
      this.pauseAutomaticTimer();
    }

    this.sleepTime = 0;
    this.updateTimerDisplay();
    this.evaluateBtn.disabled = true;
    this.evaluationResult.style.display = "none";

    console.log("🔄 Timer reiniciado");
  }

  /**
   * Actualiza la visualización del timer
   */
  updateTimerDisplay() {
    const minutes = Math.floor(this.sleepTime / 60);
    const seconds = this.sleepTime % 60;
    this.timerValue.textContent = `${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

    // Habilitar botón de evaluación si hay tiempo registrado
    if (this.sleepTime > 0) {
      this.evaluateBtn.disabled = false;
    }

    // Log del progreso cada 30 segundos para debugging
    if (this.sleepTime > 0 && this.sleepTime % 30 === 0) {
      console.log(
        `⏱️ Tiempo acumulado: ${minutes}:${seconds.toString().padStart(2, "0")}`
      );
    }
  }

  /**
   * Evalúa el tiempo de sueño y muestra resultado
   */
  async evaluateSleep() {
    const sleepMinutes = Math.floor(this.sleepTime / 60);

    let result, icon, title, recommendation;

    if (sleepMinutes < this.config.minTime) {
      result = "no-apto";
      icon = "❌";
      title = "No Apto";
      recommendation =
        "Reposar antes de reanudar labores. Se recomienda descansar al menos " +
        this.config.minTime +
        " minutos.";
    } else if (sleepMinutes < this.config.optimalTime) {
      result = "precaución";
      icon = "⚠️";
      title = "Descanso Suficiente";
      recommendation =
        "Puede continuar, pero se recomienda precaución. Ideal descansar " +
        this.config.optimalTime +
        " minutos.";
    } else {
      result = "apto";
      icon = "✅";
      title = "Apto";
      recommendation =
        "Puede continuar el turno con normalidad. Estado óptimo para el trabajo.";
    }

    // Crear objeto con datos de evaluación
    const evaluationData = {
      result,
      icon,
      title,
      recommendation,
      sleepMinutes,
    };

    // Mostrar resultado
    this.showEvaluationResult(
      result,
      icon,
      title,
      sleepMinutes,
      recommendation
    );

    // Enviar informe automáticamente
    await this.sendReport(evaluationData);

    console.log(`📊 Evaluación completada: ${title} (${sleepMinutes} min)`);
  }

  /**
   * Muestra el resultado de la evaluación
   */
  showEvaluationResult(result, icon, title, minutes, recommendation) {
    const resultIcon = document.getElementById("resultIcon");
    const resultTitle = document.getElementById("resultTitle");
    const resultTime = document.getElementById("resultTime");
    const resultRecommendation = document.getElementById(
      "resultRecommendation"
    );

    resultIcon.textContent = icon;
    resultTitle.textContent = title;
    resultTime.textContent = `Tiempo de descanso: ${minutes} minutos`;
    resultRecommendation.textContent = recommendation;

    // Aplicar clase de resultado
    this.evaluationResult.className = `evaluation-result ${result}`;
    this.evaluationResult.style.display = "block";

    // Reproducir audio correspondiente al resultado
    this.audioSystem.playAudioForState(result);
  }

  /**
   * Muestra el overlay de carga
   */
  showLoading(message = "Cargando...") {
    this.loadingOverlay.style.display = "flex";
    const loadingText = this.loadingOverlay.querySelector("p");
    if (loadingText) {
      loadingText.textContent = message;
    }
  }

  /**
   * Oculta el overlay de carga
   */
  hideLoading() {
    this.loadingOverlay.style.display = "none";
  }

  /**
   * Muestra un mensaje de error
   */
  showError(message) {
    alert("Error: " + message);
    this.hideLoading();
  }
}

/**
 * Sistema de reproducción automática de audio
 * Maneja la reproducción de audios según el estado del sistema
 */
class AudioSystem {
  constructor() {
    // Crear elementos de audio para cada estado
    this.audios = {
      noApto: new Audio('audio/no_apto.mp3'),
      descansoSuficiente: new Audio('audio/descanso_suficiente.mp3'),
      apto: new Audio('audio/apto.mp3')
    };

    // Configurar propiedades de audio
    this.setupAudioProperties();

    // Estado anterior para detectar cambios
    this.previousState = null;
  }

  /**
   * Configura las propiedades de los elementos de audio
   */
  setupAudioProperties() {
    Object.values(this.audios).forEach(audio => {
      audio.preload = 'auto';
      audio.volume = 0.8; // Volumen moderado
    });
  }

  /**
   * Reproduce el audio correspondiente al estado
   * @param {string} state - Estado del sistema ('no-apto', 'precaución', 'apto')
   */
  playAudioForState(state) {
    // Evitar reproducir el mismo audio consecutivamente
    if (this.previousState === state) {
      return;
    }

    let audioToPlay = null;

    switch (state) {
      case 'no-apto':
        audioToPlay = this.audios.noApto;
        break;
      case 'precaución':
        audioToPlay = this.audios.descansoSuficiente;
        break;
      case 'apto':
        audioToPlay = this.audios.apto;
        break;
      default:
        return; // No reproducir audio para estados no reconocidos
    }

    if (audioToPlay) {
      // Detener cualquier audio que esté reproduciéndose
      this.stopAllAudios();

      // Reproducir el nuevo audio
      audioToPlay.play().catch(error => {
        console.warn('Error al reproducir audio:', error);
      });

      this.previousState = state;
      console.log(`🔊 Reproduciendo audio para estado: ${state}`);
    }
  }

  /**
   * Detiene todos los audios que estén reproduciéndose
   */
  stopAllAudios() {
    Object.values(this.audios).forEach(audio => {
      audio.pause();
      audio.currentTime = 0;
    });
  }

  /**
   * Reproduce audio basado en el texto del estado mostrado
   * @param {string} statusText - Texto del estado mostrado en la interfaz
   */
  playAudioForStatusText(statusText) {
    if (statusText.includes('No Apto') || statusText.includes('No apto')) {
      this.playAudioForState('no-apto');
    } else if (statusText.includes('Descanso Suficiente') || statusText.includes('Descansó suficiente')) {
      this.playAudioForState('precaución');
    } else if (statusText.includes('Apto') && statusText.includes('trabajar')) {
      this.playAudioForState('apto');
    }
  }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", () => {
  new SleepMonitor();
});

// Manejar errores globales
window.addEventListener("error", (event) => {
  console.error("Error global:", event.error);
});

// Manejar errores no capturados
window.addEventListener("unhandledrejection", (event) => {
  console.error("Promesa rechazada:", event.reason);
});
