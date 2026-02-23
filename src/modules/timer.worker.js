// Web Worker for background timer
// Runs independently of main thread, survives tab switching

let timerInterval = null;
let endTime = null;
let isRunning = false;

self.onmessage = function(e) {
  const { type, payload } = e.data;
  
  switch (type) {
    case 'START':
      startTimer(payload.timeLeft);
      break;
    case 'PAUSE':
      pauseTimer();
      break;
    case 'RESET':
      resetTimer();
      break;
    case 'SYNC':
      syncTimer();
      break;
  }
};

function startTimer(timeLeft) {
  if (isRunning) return;
  
  isRunning = true;
  endTime = Date.now() + (timeLeft * 1000);
  
  // 立即发送一次状态
  postMessage({ type: 'TICK', timeLeft: Math.ceil((endTime - Date.now()) / 1000) });
  
  timerInterval = setInterval(() => {
    const now = Date.now();
    const remaining = Math.ceil((endTime - now) / 1000);
    
    if (remaining <= 0) {
      clearInterval(timerInterval);
      isRunning = false;
      postMessage({ type: 'COMPLETE' });
    } else {
      postMessage({ type: 'TICK', timeLeft: remaining });
    }
  }, 1000);
}

function pauseTimer() {
  if (!isRunning) return;
  
  clearInterval(timerInterval);
  isRunning = false;
  
  const remaining = Math.ceil((endTime - Date.now()) / 1000);
  postMessage({ type: 'PAUSED', timeLeft: Math.max(0, remaining) });
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  endTime = null;
  postMessage({ type: 'RESET' });
}

function syncTimer() {
  if (isRunning && endTime) {
    const remaining = Math.ceil((endTime - Date.now()) / 1000);
    postMessage({ type: 'SYNC', timeLeft: Math.max(0, remaining), isRunning });
  }
}