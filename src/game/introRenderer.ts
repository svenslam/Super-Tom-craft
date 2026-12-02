import { BASE_HEIGHT, IntroObstacleKind, IntroState } from './types';

function drawRoadsideObstacle(
  ctx: CanvasRenderingContext2D,
  kind: IntroObstacleKind,
  x: number,
  groundY: number,
  worldTime: number,
  bobOffset: number,
  label: string,
) {
  const ox = Math.floor(x);
  const bob = Math.sin(worldTime * 0.14 + bobOffset) * 2.5;

  if (kind === 'boomstam') {
    const oy = groundY - 14;
    // Gevallen boomstam naast het fietspad
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(ox - 24, oy, 48, 16);
    ctx.fillStyle = '#7c4f2b';
    ctx.fillRect(ox - 22, oy + 2, 44, 5);
    ctx.fillStyle = '#d6b48a';
    ctx.fillRect(ox + 18, oy + 2, 6, 12);
    // Klein mos & blaadjes
    ctx.fillStyle = '#15803d';
    ctx.fillRect(ox - 12, oy - 3, 12, 4);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ox + 2, oy - 2, 8, 3);
  } else if (kind === 'sinterklaas') {
    const oy = groundY - 48 + bob * 0.4;
    // Witte albe & rode mantel van Sinterklaas
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(ox - 9, oy + 16, 18, 32);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox - 11, oy + 14, 22, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox - 2, oy + 15, 4, 20);
    // Gezicht & lange witte baard
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(ox - 6, oy + 4, 12, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox - 7, oy + 11, 14, 12);
    ctx.fillRect(ox - 4, oy + 22, 8, 5);
    // Ogen
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox - 4, oy + 7, 2, 2);
    ctx.fillRect(ox + 2, oy + 7, 2, 2);
    // Hoge rode mijter met gouden kruis
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox - 7, oy - 9, 14, 14);
    ctx.fillRect(ox - 5, oy - 14, 10, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox - 1, oy - 11, 2, 12);
    ctx.fillRect(ox - 5, oy - 6, 10, 2);
    // Gouden Sinterklaas-staf
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox + 13, oy - 8, 3, 56);
    ctx.fillRect(ox + 13, oy - 12, 9, 3);
    ctx.fillRect(ox + 19, oy - 10, 3, 6);
  } else if (kind === 'cadeautjes') {
    const oy = groundY - 26;
    // Groot rood Sinterklaas cadeau met gouden strik
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox - 18, oy + 4, 20, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox - 10, oy + 4, 4, 22);
    ctx.fillRect(ox - 18, oy + 12, 20, 4);
    ctx.fillRect(ox - 13, oy, 10, 4);
    // Blauw cadeau ernaast
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox + 2, oy + 8, 16, 18);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ox + 8, oy + 8, 4, 18);
    ctx.fillRect(ox + 2, oy + 15, 16, 4);
    // Klein groen cadeautje bovenop
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(ox - 13, oy - 11, 13, 12);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(ox - 8, oy - 11, 3, 12);
    ctx.fillRect(ox - 13, oy - 6, 13, 3);
  } else if (kind === 'mc_creeper') {
    const oy = groundY - 40 + bob * 0.4;
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ox - 10, oy + 14, 20, 18);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(ox - 12, oy + 32, 9, 8);
    ctx.fillRect(ox + 3, oy + 32, 9, 8);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(ox - 12, oy - 4, 24, 18);
    // Creeper gezicht
    ctx.fillStyle = '#052e16';
    ctx.fillRect(ox - 8, oy + 1, 5, 5);
    ctx.fillRect(ox + 3, oy + 1, 5, 5);
    ctx.fillRect(ox - 3, oy + 6, 6, 4);
    ctx.fillRect(ox - 5, oy + 9, 10, 4);
  } else if (kind === 'mc_enderman') {
    const oy = groundY - 56 + bob * 0.3;
    ctx.fillStyle = '#09090b';
    // Lange benen & lijf
    ctx.fillRect(ox - 6, oy + 30, 4, 26);
    ctx.fillRect(ox + 2, oy + 30, 4, 26);
    ctx.fillRect(ox - 7, oy + 14, 14, 16);
    // Lange armen met grasblok
    ctx.fillRect(ox - 12, oy + 16, 4, 22);
    ctx.fillRect(ox + 8, oy + 16, 4, 18);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(ox - 8, oy, 16, 14);
    // Paarse lichtgevende ogen
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(ox - 6, oy + 6, 4, 2);
    ctx.fillRect(ox + 2, oy + 6, 4, 2);
    // Grasblok in hand
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox - 18, oy + 28, 12, 10);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ox - 18, oy + 28, 12, 4);
  } else if (kind === 'mario_hero') {
    const oy = groundY - 36 + bob;
    // Schoenen & tuinbroek
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox - 9, oy + 30, 8, 6);
    ctx.fillRect(ox + 1, oy + 30, 8, 6);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(ox - 8, oy + 20, 16, 11);
    // Rode trui & knopen
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox - 9, oy + 12, 18, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox - 5, oy + 20, 3, 3);
    ctx.fillRect(ox + 2, oy + 20, 3, 3);
    // Hoofd, snor & rode pet
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(ox - 7, oy + 3, 14, 10);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox - 6, oy + 9, 8, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox - 8, oy - 1, 16, 5);
    ctx.fillRect(ox - 12, oy + 2, 8, 2);
  } else if (kind === 'mario_goomba') {
    const oy = groundY - 26 + Math.abs(bob) * 0.4;
    // Goomba voeten & hoed
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ox - 10, oy + 20, 8, 6);
    ctx.fillRect(ox + 2, oy + 20, 8, 6);
    ctx.fillStyle = '#f5d0a9';
    ctx.fillRect(ox - 6, oy + 12, 12, 9);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(ox - 12, oy + 2, 24, 12);
    ctx.fillRect(ox - 8, oy - 2, 16, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox - 6, oy + 5, 4, 5);
    ctx.fillRect(ox + 2, oy + 5, 4, 5);
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox - 4, oy + 6, 2, 4);
    ctx.fillRect(ox + 2, oy + 6, 2, 4);
  } else if (kind === 'zelda_link') {
    const oy = groundY - 38 + bob * 0.5;
    // Laarzen & groene tuniek
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ox - 7, oy + 30, 6, 8);
    ctx.fillRect(ox + 1, oy + 30, 6, 8);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(ox - 9, oy + 14, 18, 17);
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(ox - 9, oy + 22, 18, 3);
    // Hylian schild + Master Sword
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(ox + 7, oy + 15, 9, 13);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(ox + 10, oy + 18, 3, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox - 13, oy + 4, 3, 18);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox - 15, oy + 15, 7, 2);
    // Gezicht & groene puntmuts
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(ox - 6, oy + 4, 12, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox - 7, oy + 3, 14, 3);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(ox - 8, oy - 3, 16, 6);
    ctx.fillRect(ox + 5, oy - 1, 7, 4);
  } else if (kind === 'zelda_triforce') {
    const oy = groundY - 46 + bob * 1.4;
    // Sokkel + gouden Triforce + blauwe Navi-fee
    ctx.fillStyle = '#475569';
    ctx.fillRect(ox - 12, groundY - 16, 24, 16);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ox - 4, oy, 8, 8);
    ctx.fillRect(ox - 9, oy + 9, 8, 8);
    ctx.fillRect(ox + 1, oy + 9, 8, 8);
    // Navi fee
    const nx = ox + Math.cos(worldTime * 0.1) * 14;
    const ny = oy - 8 + Math.sin(worldTime * 0.15) * 4;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(nx - 5, ny - 5, 10, 10);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(nx - 2, ny - 2, 4, 4);
  }

  // Klein retro label boven obstakel/figuur
  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  const tw = ctx.measureText(label).width + 10;
  ctx.fillRect(ox - tw / 2, groundY - 68, tw, 15);
  ctx.fillStyle = '#fde047';
  ctx.fillText(label, ox, groundY - 57);
}

export function renderIntroScene(
  ctx: CanvasRenderingContext2D,
  intro: IntroState,
  logicalWidth: number,
  logicalHeight: number,
  worldTime: number,
) {
  ctx.clearRect(0, 0, logicalWidth, logicalHeight);

  // 1. Diepe nachtelijke lucht (het is donker!)
  const nightGrad = ctx.createLinearGradient(0, 0, 0, logicalHeight);
  nightGrad.addColorStop(0, '#020617');
  nightGrad.addColorStop(0.55, '#0f172a');
  nightGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = nightGrad;
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  // Maan & knipperende sterren
  const moonX = logicalWidth - 115;
  ctx.fillStyle = 'rgba(254, 249, 195, 0.16)';
  ctx.fillRect(moonX - 10, 32, 60, 60);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(moonX, 42, 40, 40);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(moonX + 16, 46, 22, 24);

  for (let i = 0; i < 42; i++) {
    const sx =
      (((i * 193 - intro.distance * 0.18) % logicalWidth) + logicalWidth) %
      logicalWidth;
    const sy = 24 + ((i * 71) % 190);
    const twinkle = Math.sin(worldTime * 0.08 + i) > 0.2 ? 0.9 : 0.35;
    ctx.fillStyle = `rgba(248, 250, 252, ${twinkle})`;
    ctx.fillRect(Math.floor(sx), sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }

  const groundY = BASE_HEIGHT - 96;

  // 2. Verre polderhorizon (Hollandse molens & donkere bomen tussen Schagen & Heerhugowaard)
  for (let i = 0; i < 10; i++) {
    const px =
      (((i * 290 - intro.distance * 0.45) % (logicalWidth + 320)) +
        (logicalWidth + 320)) %
        (logicalWidth + 320) -
      160;
    if (i % 3 === 0) {
      // Silhoet molen
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px, groundY - 78, 24, 78);
      ctx.fillRect(px + 4, groundY - 94, 16, 16);
      const bladeRot = worldTime * 0.02 + i;
      ctx.save();
      ctx.translate(px + 12, groundY - 84);
      ctx.rotate(bladeRot);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-3, -34, 6, 68);
      ctx.fillRect(-34, -3, 68, 6);
      ctx.restore();
    } else {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(px, groundY - 40 - (i % 2) * 18, 120, 60);
    }
  }

  // 3. Schagen Start Huis & Plaatsnaambord (aan begin van de rit)
  const houseX = Math.floor(70 - intro.distance * 1.4);
  if (houseX > -280 && houseX < logicalWidth + 100) {
    // Gezellig verlicht huis in Schagen
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(houseX + 10, groundY - 122, 108, 28);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(houseX + 24, groundY - 140, 80, 20);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(houseX + 16, groundY - 94, 96, 94);
    // Warme ramen
    ctx.fillStyle = '#fde047';
    ctx.fillRect(houseX + 28, groundY - 76, 24, 24);
    ctx.fillRect(houseX + 76, groundY - 76, 24, 24);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(houseX + 54, groundY - 46, 20, 46);
    // Plaatsnaambord SCHAGEN
    const signX = houseX + 148;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(signX + 34, groundY - 52, 5, 52);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(signX, groundY - 76, 74, 26);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(signX, groundY - 76, 74, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCHAGEN', signX + 37, groundY - 59);
  }

  // 4. BEJO Heerhugowaard Aankomstgebouw aan het einde!
  const remainingPx = (intro.targetDistance - intro.distance) * 3.2;
  const bejoX = Math.floor(logicalWidth * 0.34 + remainingPx);
  if (bejoX < logicalWidth + 240 && bejoX > -320) {
    // Verlicht BEJO complex + bord Heerhugowaard
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bejoX + 40, groundY - 146, 220, 146);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bejoX + 48, groundY - 138, 204, 138);
    // Verlichte kassen & kantoorramen
    ctx.fillStyle = '#fef08a';
    for (let wx = 0; wx < 5; wx++) {
      ctx.fillRect(bejoX + 62 + wx * 38, groundY - 74, 24, 22);
      ctx.fillRect(bejoX + 62 + wx * 38, groundY - 40, 24, 22);
    }
    // Groot verlicht BEJO bord
    ctx.fillStyle = '#15803d';
    ctx.fillRect(bejoX + 66, groundY - 128, 168, 42);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.strokeRect(bejoX + 66, groundY - 128, 168, 42);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 20px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BEJO', bejoX + 150, groundY - 107);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.fillText('HEERHUGOWAARD', bejoX + 150, groundY - 93);
  }

  // 5. Lantaarnpalen langs het fietspad in het donker
  const lampSpacing = 240;
  const lampOffset = (intro.distance * 3.2) % lampSpacing;
  for (let lx = -lampOffset; lx < logicalWidth + lampSpacing; lx += lampSpacing) {
    const px = Math.floor(lx);
    ctx.fillStyle = '#334155';
    ctx.fillRect(px, groundY - 118, 5, 118);
    ctx.fillRect(px, groundY - 118, 22, 5);
    // Zachte lichtkegel onder straatlantaarn
    const lampGrad = ctx.createRadialGradient(
      px + 18,
      groundY - 112,
      2,
      px + 18,
      groundY - 50,
      78,
    );
    lampGrad.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
    lampGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lampGrad;
    ctx.beginPath();
    ctx.moveTo(px + 18, groundY - 114);
    ctx.lineTo(px - 36, groundY + 12);
    ctx.lineTo(px + 72, groundY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(px + 14, groundY - 114, 9, 5);
  }

  // 6. Donkere berm & asfalt fietspad met witte strepen
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, groundY - 8, logicalWidth, 12);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, groundY + 4, logicalWidth, logicalHeight - groundY);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, groundY + 4, logicalWidth, 4);

  const dashOffset = (intro.distance * 3.2) % 64;
  ctx.fillStyle = '#cbd5e1';
  for (let dx = -dashOffset; dx < logicalWidth + 64; dx += 64) {
    ctx.fillRect(Math.floor(dx), groundY + 34, 34, 5);
  }

  // 7. Langskomende obstakels & figuren (gaan veilig langs Tom heen)
  intro.obstacles.forEach((ob) => {
    drawRoadsideObstacle(
      ctx,
      ob.kind,
      ob.x,
      groundY + 4,
      worldTime,
      ob.bobOffset,
      ob.label,
    );
  });

  // 8. Racefiets met Voorlicht, Achterlicht, 8-bit Tom & Groene Rugzak
  const bikeX = Math.floor(logicalWidth * 0.28);
  const roadY = groundY + 28;
  const wheelR = 19;
  const rearWheelX = bikeX - 28;
  const frontWheelX = bikeX + 30;
  const wheelY = roadY - wheelR;

  // Voorlicht lichtbundel (felle witte/gele kegel voor de racefiets!)
  const headLightX = bikeX + 26;
  const headLightY = wheelY - 24;
  const beamGrad = ctx.createLinearGradient(
    headLightX,
    headLightY,
    headLightX + 320,
    headLightY + 24,
  );
  beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
  beamGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.28)');
  beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(headLightX, headLightY - 3);
  ctx.lineTo(headLightX + 320, headLightY - 58);
  ctx.lineTo(headLightX + 320, roadY + 12);
  ctx.lineTo(headLightX, headLightY + 4);
  ctx.closePath();
  ctx.fill();

  // Achterlicht rode gloed (achter de racefiets!)
  const tailLightX = bikeX - 24;
  const tailLightY = wheelY - 19;
  const tailGrad = ctx.createRadialGradient(
    tailLightX - 6,
    tailLightY,
    2,
    tailLightX - 18,
    tailLightY,
    46,
  );
  tailGrad.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
  tailGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = tailGrad;
  ctx.fillRect(tailLightX - 64, tailLightY - 40, 70, 80);

  // Racefiets wielen (dunne racebanden + draaiende spaken)
  for (const wx of [rearWheelX, frontWheelX]) {
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(wx, wheelY, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    for (let s = 0; s < 4; s++) {
      const a = intro.wheelAngle + (s * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * (wheelR - 2), wheelY - Math.sin(a) * (wheelR - 2));
      ctx.lineTo(wx + Math.cos(a) * (wheelR - 2), wheelY + Math.sin(a) * (wheelR - 2));
      ctx.stroke();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(wx - 2, wheelY - 2, 4, 4);
  }

  // Racefiets frame (rood/zwart sportframe + racestuur)
  const crankX = bikeX - 2;
  const crankY = wheelY + 2;
  const seatX = bikeX - 15;
  const seatY = wheelY - 22;
  const stemX = bikeX + 19;
  const stemY = wheelY - 24;

  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(rearWheelX, wheelY);
  ctx.lineTo(crankX, crankY);
  ctx.lineTo(seatX + 3, seatY + 4);
  ctx.closePath();
  ctx.moveTo(crankX, crankY);
  ctx.lineTo(stemX, stemY + 4);
  ctx.lineTo(seatX + 3, seatY + 4);
  ctx.moveTo(stemX, stemY + 4);
  ctx.lineTo(frontWheelX, wheelY);
  ctx.stroke();

  // Zadel
  ctx.fillStyle = '#111827';
  ctx.fillRect(seatX - 6, seatY - 2, 13, 4);

  // Krom racestuur (drop bar!)
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(stemX, stemY + 3);
  ctx.lineTo(stemX + 3, stemY - 3);
  ctx.lineTo(stemX + 10, stemY - 3);
  ctx.arc(stemX + 9, stemY + 2, 5, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  // Achterlicht & Voorlicht lampjes
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(tailLightX - 2, tailLightY - 2, 6, 5);
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(tailLightX - 1, tailLightY - 1, 2, 3);

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(headLightX - 2, headLightY - 3, 7, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(headLightX + 2, headLightY - 2, 4, 4);

  // Draaiend been & trapper
  const pedalX = crankX + Math.cos(intro.pedalAngle) * 8;
  const pedalY = crankY + Math.sin(intro.pedalAngle) * 8;

  // --- 8-BIT TOM OP DE RACEFIETS + GROENE RUGZAK ---
  const leanBob = Math.sin(intro.pedalAngle * 2) * 1.2;

  // Achterbeen (licht schuin naar achteren/trapper)
  ctx.strokeStyle = '#3f3d2b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(seatX, seatY + 2);
  ctx.lineTo(crankX - Math.cos(intro.pedalAngle) * 6, crankY - Math.sin(intro.pedalAngle) * 6);
  ctx.stroke();

  // Groene Rugzak (op Tom's rug!)
  ctx.fillStyle = '#14532d';
  ctx.fillRect(bikeX - 25, seatY - 24 + leanBob, 14, 19);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(bikeX - 23, seatY - 22 + leanBob, 10, 15);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(bikeX - 21, seatY - 14 + leanBob, 7, 5);

  // Tom's voorovergebogen olijfgroene jas + zwarte rits + rood accent
  ctx.save();
  ctx.translate(bikeX - 8, seatY - 4 + leanBob);
  ctx.rotate(0.45);
  ctx.fillStyle = '#5e5b41';
  ctx.fillRect(-6, -20, 15, 21);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(7, -18, 2, 18);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(6, -16, 3, 3);
  // Arm naar racestuur
  ctx.fillStyle = '#5e5b41';
  ctx.fillRect(5, -15, 16, 6);
  ctx.fillStyle = '#f5b98b';
  ctx.fillRect(20, -14, 4, 5);
  ctx.restore();

  // Voorbeen met olijfgroene broek, zwart kniestuk & donkere schoen op de trapper
  ctx.strokeStyle = '#504e37';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(seatX + 2, seatY + 2);
  const kneeX = (seatX + 2 + pedalX) * 0.5 + 7;
  const kneeY = (seatY + 2 + pedalY) * 0.5 - 3;
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(pedalX, pedalY);
  ctx.stroke();
  // Kniestuk
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(Math.floor(kneeX - 3), Math.floor(kneeY - 3), 6, 6);
  // Schoentje & trapper
  ctx.fillStyle = '#27272a';
  ctx.fillRect(Math.floor(pedalX - 4), Math.floor(pedalY - 2), 10, 5);

  // Tom's Hoofd (huid, zwarte bril & bordeauxrode muts)
  const headX = bikeX + 5;
  const headY = seatY - 31 + leanBob;
  ctx.fillStyle = '#f5b98b';
  ctx.fillRect(headX, headY + 5, 13, 10);
  // Bordeauxrode muts
  ctx.fillStyle = '#6f2939';
  ctx.fillRect(headX - 1, headY - 2, 14, 6);
  ctx.fillStyle = '#451822';
  ctx.fillRect(headX - 2, headY + 3, 16, 3);
  // Vriendelijk oog & lichte montuur-bril (geen donker boevenmasker)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(headX + 9, headY + 8, 2, 2);
  ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.fillRect(headX + 7, headY + 7, 5, 4);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(headX + 7, headY + 7, 5, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(headX + 3, headY + 8, 4, 1);

  // Snelheidsstreepjes rondom Tom als je snel trapt!
  if (intro.speed > 4.5) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    intro.windLines.forEach((wl) => {
      ctx.fillRect(Math.floor(wl.x), Math.floor(wl.y), wl.len, 2);
    });
  }

  // Aankomst banner bij BEJO
  if (intro.arriving) {
    ctx.fillStyle = 'rgba(17, 24, 39, 0.9)';
    ctx.fillRect(logicalWidth / 2 - 210, 86, 420, 48);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.strokeRect(logicalWidth / 2 - 210, 86, 420, 48);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 18px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      '🏢 AANGEKOMEN BIJ BEJO HEERHUGOWAARD!',
      logicalWidth / 2,
      116,
    );
  }
}
