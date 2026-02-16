import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  size: number;
  speed: number;
  brightness: number;
  angle: number;
}

export function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const initStars = () => {
      const stars: Star[] = [];
      const count = 150;
      for (let i = 0; i < count; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        stars.push({
          x, y, baseX: x, baseY: y,
          size: Math.random() * 2 + 0.5,
          speed: Math.random() * 0.02 + 0.01,
          brightness: Math.random() * 0.5 + 0.5,
          angle: Math.random() * Math.PI * 2,
        });
      }
      starsRef.current = stars;
    };

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initStars();
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };

    let animId: number;
    const animate = () => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const { x: mx, y: my } = mouseRef.current;

      starsRef.current.forEach((star) => {
        star.angle += star.speed;
        const dx = mx - star.baseX;
        const dy = my - star.baseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        let fx = 0, fy = 0;
        if (dist < 200 && dist > 0) {
          const force = (1 - dist / 200) * 30;
          fx = (dx / dist) * force;
          fy = (dy / dist) * force;
        }

        star.x = star.baseX + Math.cos(star.angle) * 10 + fx;
        star.y = star.baseY + Math.sin(star.angle * 1.5) * 10 + fy;

        const pulse = Math.sin(star.angle * 2) * 0.3 + 0.7;
        const alpha = star.brightness * pulse;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.fill();
      });

      animId = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    animate();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className="min-h-screen relative">
      <canvas ref={canvasRef} className="absolute inset-0" />
      <div className="relative z-10 flex min-h-screen items-center justify-center">
        <div className="text-center px-4">
          <h1 
            className="text-5xl md:text-8xl font-black mb-4 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent animate-pulse"
            style={{ fontFamily: 'Orbitron, sans-serif' }}
          >
            WELCOME TO HXLY
          </h1>
          <p className="text-xl md:text-2xl text-slate-300 mb-8">
            Your Ultimate PUBG Statistics Platform
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-sm text-slate-300">
            <div className="flex items-center gap-2 bg-slate-800/50 px-4 py-2 rounded-full border border-slate-700">
              <span className="text-cyan-400">📊</span>
              <span>Детальная статистика</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/50 px-4 py-2 rounded-full border border-slate-700">
              <span className="text-purple-400">🧮</span>
              <span>TIR Калькулятор</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/50 px-4 py-2 rounded-full border border-slate-700">
              <span className="text-pink-400">🤖</span>
              <span>AI Аналитика</span>
            </div>
          </div>
          <div className="mt-12 text-slate-600 text-sm animate-bounce">
            ← Наведите мышь на левый край для меню
          </div>
        </div>
      </div>
    </div>
  );
}
