(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const W = canvas.width, H = canvas.height;

  // Game state
  const state = {
    running: true,
    score: 0,
    highScore: Number(localStorage.getItem('gp_highscore') || 0),
    round: 1,
  };

  const keys = { up: false, down: false };

  // Entities
  const PADDLE_H = 90, PADDLE_W = 14;
  const BALL_R = 9;

  const player = { x: 40, y: H/2 - PADDLE_H/2, w: PADDLE_W, h: PADDLE_H, speed: 7 };
  const ai = { x: W - 40 - PADDLE_W, y: H/2 - PADDLE_H/2, w: PADDLE_W, h: PADDLE_H, speed: 6 };

  const ball = {
    x: W/2, y: H/2, r: BALL_R,
    vx: 5, vy: 2.5, speedCap: 13
  };

  // Helpers
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function resetBall(toLeft = false) {
    ball.x = W/2; ball.y = H/2;
    const base = 5 + Math.min(6, Math.floor(state.round/2));
    const angle = (Math.random() * 0.6 - 0.3); // -0.3..0.3
    const dir = toLeft ? -1 : 1;
    ball.vx = dir * (base + Math.random()*2);
    ball.vy = (base/2) * angle;
  }

  function drawCourt() {
    ctx.save();
    ctx.strokeStyle = 'rgba(125,249,255,0.15)';
    ctx.lineWidth = 1;
    for (let x=60; x<W; x+=60){
      ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, H-20); ctx.stroke();
    }
    for (let y=40; y<H; y+=40){
      ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(W-30, y); ctx.stroke();
    }
    ctx.setLineDash([10, 12]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(125,249,255,0.45)';
    ctx.beginPath(); ctx.moveTo(W/2, 20); ctx.lineTo(W/2, H-20); ctx.stroke();
    ctx.restore();
  }

  function drawPaddle(p) {
    ctx.save();
    ctx.shadowColor = 'rgba(125,249,255,0.8)';
    ctx.shadowBlur = 18;
    const grd = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
    grd.addColorStop(0, '#7df9ff');
    grd.addColorStop(1, '#a855f7');
    ctx.fillStyle = grd;
    roundRect(ctx, p.x, p.y, p.w, p.h, 8);
    ctx.fill();
    ctx.restore();
  }

  function drawBall() {
    ctx.save();
    ctx.shadowColor = 'rgba(168,85,247,0.9)';
    ctx.shadowBlur = 18;
    const g = ctx.createRadialGradient(ball.x, ball.y, 2, ball.x, ball.y, 14);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#7df9ff');
    g.addColorStop(1, 'rgba(125,249,255,0.1)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }

  function drawScoreHUD() {
    ctx.save();
    ctx.font = '700 28px Inter, ui-sans-serif, system-ui';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8f9ff';
    ctx.shadowColor = 'rgba(125,249,255,0.75)';
    ctx.shadowBlur = 14;
    ctx.fillText(`SCORE ${state.score}`, W/2, 16);
    ctx.restore();

    ctx.save();
    ctx.font = '600 18px Inter, ui-sans-serif, system-ui';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfeaff';
    ctx.shadowColor = 'rgba(125,249,255,0.55)';
    ctx.shadowBlur = 10;
    ctx.fillText(`HIGH ${state.highScore}`, 20, 16);
    ctx.restore();
  }

  function drawGoldyporter() {
    const text = 'goldyporter';
    ctx.save();
    ctx.font = '700 40px Inter, ui-sans-serif, system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(125,249,255,0.9)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#f8fcff';
    ctx.fillText(text, W/2, H - 18);
    ctx.shadowBlur = 30;
    ctx.strokeStyle = 'rgba(168,85,247,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const w = ctx.measureText(text).width;
    ctx.moveTo(W/2 - w/2, H - 14);
    ctx.lineTo(W/2 + w/2, H - 14);
    ctx.stroke();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w/2, h/2);
    ctx.beginPath();
    ctx.moveTo(x+rr, y);
    ctx.arcTo(x+w, y, x+w, y+h, rr);
    ctx.arcTo(x+w, y+h, x, y+h, rr);
    ctx.arcTo(x, y+h, x, y, rr);
    ctx.arcTo(x, y, x+w, y, rr);
    ctx.closePath();
  }

  function collideBallWithPaddle(p) {
    if (ball.x + ball.r < p.x || ball.x - ball.r > p.x + p.w) return false;
    if (ball.y + ball.r < p.y || ball.y - ball.r > p.y + p.h) return false;
    return true;
  }

  function update() {
    if (!state.running) return;

    // Keyboard
    if (keys.up) player.y -= player.speed;
    if (keys.down) player.y += player.speed;
    player.y = clamp(player.y, 20, H - 20 - player.h);

    // AI
    const aiTarget = ball.y - ai.h/2;
    const aiSpeed = 4 + Math.min(6, state.round * 0.8);
    ai.y += clamp(aiTarget - ai.y, -aiSpeed, aiSpeed);
    ai.y = clamp(ai.y, 20, H - 20 - ai.h);

    // Ball
    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.y - ball.r < 20) { ball.y = 20 + ball.r; ball.vy = Math.abs(ball.vy); }
    if (ball.y + ball.r > H - 20) { ball.y = H - 20 - ball.r; ball.vy = -Math.abs(ball.vy); }

    if (ball.vx < 0 && collideBallWithPaddle(player)) {
      ball.x = player.x + player.w + ball.r + 1;
      const hitPos = ((ball.y - player.y) / player.h) - 0.5;
      ball.vx = Math.min(Math.abs(ball.vx) + 0.6, ball.speedCap);
      ball.vx = Math.abs(ball.vx);
      ball.vy += hitPos * 6;
      state.score += 1;
      if (state.score > state.highScore) {
        state.highScore = state.score;
        localStorage.setItem('gp_highscore', String(state.highScore));
      }
      if (state.score % 6 === 0) state.round += 1;
    } else if (ball.vx > 0 && collideBallWithPaddle(ai)) {
      ball.x = ai.x - ball.r - 1;
      const hitPos = ((ball.y - ai.y) / ai.h) - 0.5;
      ball.vx = -Math.min(Math.abs(ball.vx) + 0.4, ball.speedCap);
      ball.vy += hitPos * 5.5;
    }

    if (ball.x + ball.r < 0) {
      state.score = 0;
      state.round = 1;
      resetBall(false);
    } else if (ball.x - ball.r > W) {
      state.score += 3;
      if (state.score > state.highScore) {
        state.highScore = state.score;
        localStorage.setItem('gp_highscore', String(state.highScore));
      }
      resetBall(true);
    }
  }

  function render() {
    ctx.clearRect(0,0,W,H);
    ctx.save();
    ctx.strokeStyle = 'rgba(125,249,255,0.35)';
    ctx.shadowColor = 'rgba(125,249,255,0.35)';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2;
    roundRect(ctx, 16, 16, W-32, H-32, 16);
    ctx.stroke();
    ctx.restore();

    drawCourt();
    drawPaddle(player);
    drawPaddle(ai);
    drawBall();
    drawScoreHUD();
    drawGoldyporter();

    if (!state.running) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0,0,W,H);
      ctx.font = '800 46px Inter, ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e8f9ff';
      ctx.shadowColor = 'rgba(125,249,255,0.85)';
      ctx.shadowBlur = 20;
      ctx.fillText('PAUSED', W/2, H/2 - 8);
      ctx.restore();
    }
  }

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }
  loop();

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') keys.up = true;
    if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') keys.down = true;
    if (e.key.toLowerCase() === 'p') togglePause();
    if (e.key.toLowerCase() === 'r') resetGame();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') keys.up = false;
    if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') keys.down = false;
  });

  // Mouse control
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;
    player.y = clamp(y - player.h/2, 20, H - 20 - player.h);
  });

  // Touch control
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const y = touch.clientY - rect.top;
    player.y = clamp(y - player.h/2, 20, H - 20 - player.h);
  }, { passive: false });

  function togglePause() {
    state.running = !state.running;
  }
  function resetGame() {
    state.score = 0; state.round = 1;
    player.y = H/2 - player.h/2;
    ai.y = H/2 - ai.h/2;
    resetBall(Math.random() < 0.5);
    state.running = true;
  }

  document.getElementById('btnPause').addEventListener('click', togglePause);
  document.getElementById('btnReset').addEventListener('click', resetGame);

  resetBall(Math.random() < 0.5);
  document.getElementById('highScore').textContent = String(state.highScore);
})();