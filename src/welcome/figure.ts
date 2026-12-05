const center = 320;
export const fieldSize = center * 2;

// The outer limbs trace the second posture of Vitruvian's emblem.
export const contours = [
  'M320 125 C286 125 277 148 279 173 Q276 191 289 195 Q295 213 308 220 Q320 229 332 220 Q345 213 351 195 Q364 191 361 173 C363 148 354 125 320 125Z',
  'M302 216 Q302 238 279 243 L242 250 Q214 251 193 259 L117 267 Q85 266 61 272 L45 280 Q43 286 59 283 L76 281 L63 288 Q62 295 79 291 L115 281 Q169 281 202 280 Q226 279 253 273 Q263 292 267 317 Q274 342 269 363 Q262 391 268 420 Q278 454 285 483 L290 541 Q290 551 275 560 Q270 568 290 570 L308 568 Q316 566 313 554 L311 499 Q310 465 316 425 L320 410 L324 425 Q330 465 329 499 L327 554 Q324 566 332 568 L350 570 Q370 568 365 560 Q350 551 350 541 L355 483 Q362 454 372 420 Q378 391 371 363 Q366 342 373 317 Q377 292 387 273 Q414 279 438 280 Q471 281 525 281 L561 291 Q578 295 577 288 L564 281 L581 283 Q597 286 595 280 L579 272 Q555 266 523 267 L447 259 Q426 251 398 250 L361 243 Q338 238 338 216',
  'M283 242 Q250 232 223 213 Q195 195 163 178 L102 139 L82 121 Q75 115 75 123 L85 136 L71 126 Q63 122 65 131 L82 148 Q92 156 105 157 L153 197 Q190 223 211 236 L244 253 M357 242 Q390 232 417 213 Q445 195 477 178 L538 139 L558 121 Q565 115 565 123 L555 136 L569 126 Q577 122 575 131 L558 148 Q548 156 535 157 L487 197 Q450 223 429 236 L396 253',
  'M269 367 Q244 394 230 434 L191 499 Q181 516 166 519 Q152 527 163 533 Q184 538 205 524 L218 502 Q243 470 264 432 L284 409 M371 367 Q396 394 410 434 L449 499 Q459 516 474 519 Q488 527 477 533 Q456 538 435 524 L422 502 Q397 470 376 432 L356 409',
];

export const anatomy = [
  'M295 156 Q320 148 345 156 M294 180 Q302 175 308 181 M332 181 Q338 175 346 180 M318 181 L315 195 L323 197 M308 204 Q321 209 332 204',
  'M320 222 L320 369 Q318 383 320 404 M282 256 Q300 255 320 267 Q340 255 358 256 M258 268 Q273 272 278 293 Q299 302 320 292 Q341 302 362 293 Q367 272 382 268',
  'M282 313 Q303 312 320 328 Q337 312 358 313 M279 333 Q303 332 320 346 Q337 332 361 333 M281 351 Q298 351 320 363 Q342 351 359 351 M276 385 Q301 385 320 404 Q339 385 364 385',
  'M274 408 Q294 419 297 451 L303 482 M366 408 Q346 419 343 451 L337 482 M296 487 Q304 491 309 485 M331 485 Q336 491 344 487 M296 503 L300 545 M344 503 L340 545',
  'M202 274 Q167 273 138 275 M438 274 Q473 273 502 275 M211 222 L161 189 M429 222 L479 189 M233 450 L202 502 M407 450 L438 502',
];

type Point = { x: number; y: number };
type Particle = Point & { startX: number; startY: number; size: number; shade: number; delay: number; turn: number };

function noise(seed: number) {
  const fraction = Math.sin(seed * 78.233 + 19.17) * 43758.5453;
  return fraction - Math.floor(fraction);
}

function buildParticles(paths: NodeListOf<SVGPathElement>) {
  const points: Point[] = [];
  for (const path of paths) {
    const length = path.getTotalLength();
    for (let distance = 0; distance < length; distance += 2.6) {
      points.push(path.getPointAtLength(distance));
    }
  }
  for (let index = 0; index < 470; index++) {
    const angle = index / 470 * Math.PI * 2;
    points.push({ x: center + 285 * Math.cos(angle), y: 314 + 285 * Math.sin(angle) });
  }
  return points.map((point, index): Particle => {
    const seed = index * 8;
    const angle = Math.PI * 2 * noise(seed);
    const radius = 305 * Math.pow(noise(seed + 1), .68);
    return {
      x: point.x, y: point.y,
      startX: center + radius * Math.cos(angle),
      startY: center + radius * Math.sin(angle) * .94,
      size: .45 + noise(seed + 2) ** 2 * 1.5,
      shade: Math.floor(noise(seed + 3) * 4),
      delay: noise(seed + 4) * .2,
      turn: (noise(seed + 5) - .5) * 92,
    };
  });
}

export function drawFigure(canvas: HTMLCanvasElement, paths: NodeListOf<SVGPathElement>) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const particles = buildParticles(paths);
  const style = getComputedStyle(canvas);
  const palette = ['--welcome-aqua', '--welcome-blue', '--welcome-violet', '--welcome-lime']
    .map(name => style.getPropertyValue(name).trim());
  const shades = palette.map((_, shade) => particles.filter(point => point.shade === shade));

  return (progress: number) => {
    const scale = canvas.width / fieldSize;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, fieldSize, fieldSize);
    shades.forEach((points, shade) => {
      context.fillStyle = palette[shade];
      context.beginPath();
      for (const point of points) {
        const time = Math.max(0, Math.min(1, (progress - point.delay) / .8));
        const ease = time * time * (3 - 2 * time);
        const arc = Math.sin(time * Math.PI) * point.turn;
        const x = point.startX + (point.x - point.startX) * ease + arc;
        const y = point.startY + (point.y - point.startY) * ease - arc * .45;
        const radius = point.size;
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      }
      context.fill();
    });
  };
}
