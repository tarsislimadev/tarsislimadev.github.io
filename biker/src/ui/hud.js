export class HUD {
  constructor() {
    this.speedEl = document.getElementById('speedValue');
    this.timerEl = document.getElementById('timerValue');
    this.checkpointEl = document.getElementById('checkpointValue');
    this.messageBox = document.getElementById('messageBox');
    this.messageTitle = document.getElementById('messageTitle');
    this.messageSub = document.getElementById('messageSub');
  }

  updateSpeed(speed) {
    this.speedEl.textContent = Math.round(speed);
  }

  updateTimer(timeSeconds) {
    const mins = Math.floor(timeSeconds / 60);
    const secs = (timeSeconds % 60).toFixed(3).padStart(6, '0');
    this.timerEl.textContent = `${mins}:${secs}`;
    this.timerEl.style.color = timeSeconds < 10 ? '#ff4444' : '#fff';
  }

  updateCheckpoint(current, total) {
    this.checkpointEl.textContent = `${current} / ${total}`;
  }

  showMessage(title, sub, duration = 0) {
    this.messageTitle.textContent = title;
    this.messageSub.textContent = sub;
    this.messageBox.classList.add('visible');
    if (duration > 0) {
      setTimeout(() => this.hideMessage(), duration);
    }
  }

  hideMessage() {
    this.messageBox.classList.remove('visible');
  }

  showCountdown(count) {
    this.showMessage(count > 0 ? count.toString() : 'GO!', '', 1000);
  }
}