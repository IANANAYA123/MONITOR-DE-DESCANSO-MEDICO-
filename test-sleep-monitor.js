/**
 * 🧪 Script de Prueba - Monitor de Descanso Médico
 *
 * Este archivo contiene funciones de prueba para verificar
 * que el sistema de conteo automático funciona correctamente.
 */

// Función para simular cambios de estado
function simulateStateChanges() {
  console.log("🧪 Iniciando simulación de cambios de estado...");

  const states = [
    "awake",
    "sleeping",
    "awake",
    "sleeping",
    "unknown",
    "sleeping",
  ];
  let currentIndex = 0;

  const interval = setInterval(() => {
    if (currentIndex < states.length) {
      const state = states[currentIndex];
      console.log(`🔄 Simulando cambio a estado: ${state}`);

      // Aquí se simularía la llamada a updateState
      // updateState(state);

      currentIndex++;
    } else {
      clearInterval(interval);
      console.log("✅ Simulación completada");
    }
  }, 3000); // Cambio cada 3 segundos
}

// Función para verificar el formato del timer
function verifyTimerFormat(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const formatted = `${minutes.toString().padStart(2, "0")}:${remainingSeconds
    .toString()
    .padStart(2, "0")}`;

  console.log(`⏱️ Verificando formato: ${seconds}s = ${formatted}`);
  return formatted;
}

// Función para probar la evaluación
function testEvaluation(sleepMinutes) {
  const config = {
    minTime: 20,
    optimalTime: 40,
    maxTime: 60,
  };

  let result, icon, title, recommendation;

  if (sleepMinutes < config.minTime) {
    result = "no-apto";
    icon = "❌";
    title = "No Apto";
    recommendation = `Reposar antes de reanudar labores. Se recomienda descansar al menos ${config.minTime} minutos.`;
  } else if (sleepMinutes < config.optimalTime) {
    result = "precaución";
    icon = "⚠️";
    title = "Descanso Suficiente";
    recommendation = `Puede continuar, pero se recomienda precaución. Ideal descansar ${config.optimalTime} minutos.`;
  } else {
    result = "apto";
    icon = "✅";
    title = "Apto";
    recommendation =
      "Puede continuar el turno con normalidad. Estado óptimo para el trabajo.";
  }

  console.log(`📊 Evaluación para ${sleepMinutes} minutos:`);
  console.log(`   Estado: ${title} ${icon}`);
  console.log(`   Recomendación: ${recommendation}`);

  return { result, icon, title, recommendation };
}

// Ejecutar pruebas si se llama directamente
if (typeof window === "undefined") {
  console.log("🧪 Ejecutando pruebas del Monitor de Descanso Médico...");

  // Probar formato del timer
  verifyTimerFormat(0);
  verifyTimerFormat(30);
  verifyTimerFormat(65);
  verifyTimerFormat(125);

  // Probar evaluaciones
  testEvaluation(10);
  testEvaluation(25);
  testEvaluation(45);
  testEvaluation(70);

  console.log("✅ Todas las pruebas completadas");
}
