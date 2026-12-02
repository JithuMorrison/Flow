import React, { useState, useRef, useCallback, useEffect } from 'react';
import { toPng } from 'html-to-image';
import './Horse.css';

/* ── Animation mode definitions ─────────────────────────── */

const ANIM_MODES = {
  idle: { cssClass: 'animate-idle', speed: '3s', dur: 3, label: '🧍 Idle' },
  walk: { cssClass: 'animate', speed: '1.6s', dur: 1.6, label: '🚶 Walk' },
  run: { cssClass: 'animate', speed: '0.8s', dur: 0.8, label: '🏃 Run' },
  eat: { cssClass: 'animate-eat', speed: '2.5s', dur: 2.5, label: '🌿 Eat' },
};

const SPRITE_SIZES = [
  { label: 'Small', fontSize: 30, w: 350, h: 300 },
  { label: 'Medium', fontSize: 50, w: 550, h: 450 },
  { label: 'Large', fontSize: 70, w: 750, h: 600 },
  { label: 'XL', fontSize: 100, w: 1050, h: 850 },
];

const BONE_DEFS = {
  'front-right': { label: 'Front leg (right)', selector: '.front-leg.right', baseRotation: 0 },
  'front-right-shoulder': { label: 'Front right / shoulder', selector: '.front-leg.right > .shoulder', baseRotation: 0 },
  'front-right-upper': { label: 'Front right / upper', selector: '.front-leg.right .upper', baseRotation: 0 },
  'front-right-knee': { label: 'Front right / knee', selector: '.front-leg.right .knee', baseRotation: 0 },
  'front-right-lower': { label: 'Front right / lower', selector: '.front-leg.right .lower', baseRotation: 12 },
  'front-right-ankle': { label: 'Front right / ankle', selector: '.front-leg.right .ankle', baseRotation: 20 },
  'front-right-foot': { label: 'Front right / foot', selector: '.front-leg.right .foot', baseRotation: 30 },
  'front-right-hoof': { label: 'Front right / hoof', selector: '.front-leg.right .hoof', baseRotation: 55 },
  'back-right': { label: 'Back leg (right)', selector: '.back-leg.right', baseRotation: 0 },
  'back-right-top': { label: 'Back right / top', selector: '.back-leg.right > .top', baseRotation: 25 },
  'back-right-thigh': { label: 'Back right / thigh', selector: '.back-leg.right .thigh', baseRotation: -95 },
  'back-right-lower-leg': { label: 'Back right / lower leg', selector: '.back-leg.right .lower-leg', baseRotation: 47 },
  'back-right-foot': { label: 'Back right / foot', selector: '.back-leg.right .foot', baseRotation: -70 },
  'back-right-hoof': { label: 'Back right / hoof', selector: '.back-leg.right .hoof', baseRotation: -5 },
  tail: { label: 'Tail', selector: '.tail', baseRotation: 10 },
  body: { label: 'Body', selector: '.body', baseRotation: 0 },
  neck: { label: 'Neck', selector: '.neck', baseRotation: 45 },
  'front-left': { label: 'Front leg (left)', selector: '.front-leg.left', baseRotation: 0 },
  'front-left-shoulder': { label: 'Front left / shoulder', selector: '.front-leg.left > .shoulder', baseRotation: 0 },
  'front-left-upper': { label: 'Front left / upper', selector: '.front-leg.left .upper', baseRotation: 0 },
  'front-left-knee': { label: 'Front left / knee', selector: '.front-leg.left .knee', baseRotation: 0 },
  'front-left-lower': { label: 'Front left / lower', selector: '.front-leg.left .lower', baseRotation: 12 },
  'front-left-ankle': { label: 'Front left / ankle', selector: '.front-leg.left .ankle', baseRotation: 20 },
  'front-left-foot': { label: 'Front left / foot', selector: '.front-leg.left .foot', baseRotation: 30 },
  'front-left-hoof': { label: 'Front left / hoof', selector: '.front-leg.left .hoof', baseRotation: 55 },
  'back-left': { label: 'Back leg (left)', selector: '.back-leg.left', baseRotation: 0 },
  'back-left-top': { label: 'Back left / top', selector: '.back-leg.left > .top', baseRotation: 25 },
  'back-left-thigh': { label: 'Back left / thigh', selector: '.back-leg.left .thigh', baseRotation: -95 },
  'back-left-lower-leg': { label: 'Back left / lower leg', selector: '.back-leg.left .lower-leg', baseRotation: 47 },
  'back-left-foot': { label: 'Back left / foot', selector: '.back-leg.left .foot', baseRotation: -70 },
  'back-left-hoof': { label: 'Back left / hoof', selector: '.back-leg.left .hoof', baseRotation: -5 },
  head: { label: 'Head', selector: '.head', baseRotation: -40 },
};

const BONE_GROUPS = {};

const BONE_PARENTS = {
  'front-right-shoulder': 'front-right',
  'front-right-upper': 'front-right-shoulder',
  'front-right-knee': 'front-right-upper',
  'front-right-lower': 'front-right-knee',
  'front-right-ankle': 'front-right-lower',
  'front-right-foot': 'front-right-ankle',
  'front-right-hoof': 'front-right-foot',
  'back-right-top': 'back-right',
  'back-right-thigh': 'back-right-top',
  'back-right-lower-leg': 'back-right-thigh',
  'back-right-foot': 'back-right-lower-leg',
  'back-right-hoof': 'back-right-foot',
  tail: 'body',
  neck: 'body',
  head: 'neck',
  'front-left-shoulder': 'front-left',
  'front-left-upper': 'front-left-shoulder',
  'front-left-knee': 'front-left-upper',
  'front-left-lower': 'front-left-knee',
  'front-left-ankle': 'front-left-lower',
  'front-left-foot': 'front-left-ankle',
  'front-left-hoof': 'front-left-foot',
  'back-left-top': 'back-left',
  'back-left-thigh': 'back-left-top',
  'back-left-lower-leg': 'back-left-thigh',
  'back-left-foot': 'back-left-lower-leg',
  'back-left-hoof': 'back-left-foot',
};

const BONE_LIMITS = {
  body: { x: 0.04, y: 0.04, rotation: 8 },
  tail: { x: 0.08, y: 0.08, rotation: 35 },
  neck: { x: 0.08, y: 0.12, rotation: 90 },
  head: { x: 0.12, y: 0.16, rotation: 55 },
  'front-right': { x: 0.04, y: 0.04, rotation: 12 },
  'front-left': { x: 0.04, y: 0.04, rotation: 12 },
  'back-right': { x: 0.04, y: 0.04, rotation: 15 },
  'back-left': { x: 0.04, y: 0.04, rotation: 15 },
  default: { x: 0.16, y: 0.16, rotation: 50 },
};

function getBoneLimits(boneKey) {
  return BONE_LIMITS[boneKey] || BONE_LIMITS.default;
}

function clampBonePose(boneKey, pose) {
  const limits = getBoneLimits(boneKey);
  return {
    x: Math.max(-limits.x, Math.min(limits.x, pose.x)),
    y: Math.max(-limits.y, Math.min(limits.y, pose.y)),
    rotation: Math.max(-limits.rotation, Math.min(limits.rotation, pose.rotation)),
  };
}

const createEditorFrame = () => ({ bones: {} });

function getBonePose(frame, boneKey) {
  return frame?.bones?.[boneKey] || { x: 0, y: 0, rotation: 0 };
}

function formatEditorTransform(boneKey, pose) {
  const { baseRotation } = BONE_DEFS[boneKey];
  const x = (pose.x * 100).toFixed(3).replace(/\.000$/, '');
  const y = (pose.y * 100).toFixed(3).replace(/\.000$/, '');
  return `rotate(${baseRotation + pose.rotation}deg) translatex(${x}%) translatey(${y}%)`;
}

function formatPreviewTransform(boneKey, pose) {
  const { baseRotation } = BONE_DEFS[boneKey];
  return `translatex(calc(var(--horse-width) * ${pose.x})) ` +
    `translatey(calc(var(--horse-height) * ${pose.y})) ` +
    `rotate(${baseRotation + pose.rotation}deg)`;
}

function buildAnimationCss(frames) {
  const keyframes = Object.keys(BONE_DEFS).map(boneKey => {
    const points = frames.map((frame, index) => {
      const percent = frames.length === 1 ? 0 : (index / (frames.length - 1)) * 100;
      return `  ${percent.toFixed(1)}% { transform: ${formatEditorTransform(boneKey, getBonePose(frame, boneKey))}; }`;
    }).join('\n');
    return `@keyframes custom-${boneKey} {\n${points}\n}`;
  }).join('\n\n');

  const bindings = Object.keys(BONE_DEFS).map(boneKey =>
    `.custom-horse-animation ${BONE_DEFS[boneKey].selector} { animation: custom-${boneKey} var(--custom-animation-duration, 2.5s) ease-in-out infinite; }`,
  ).join('\n');

  return `${keyframes}\n\n${bindings}`;
}

/* ── Helpers ────────────────────────────────────────────── */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/* ── Component ──────────────────────────────────────────── */

const CreatureViewer = () => {
  const [animation, setAnimation] = useState('run');
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [frameCount, setFrameCount] = useState(8);
  const [spriteSizeIdx, setSpriteSizeIdx] = useState(1);
  const [boneEditorOpen, setBoneEditorOpen] = useState(false);
  const [selectedBone, setSelectedBone] = useState('head');
  const [editorMoveMode, setEditorMoveMode] = useState('group');
  const [editorFrameIndex, setEditorFrameIndex] = useState(0);
  const [editorFrames, setEditorFrames] = useState([createEditorFrame()]);
  const [copiedCss, setCopiedCss] = useState(false);
  const [editorHistory, setEditorHistory] = useState([]);

  const horseRef = useRef(null);
  const captureRef = useRef(null);
  const dragRef = useRef(null);

  const mode = ANIM_MODES[animation];
  const spriteSize = SPRITE_SIZES[spriteSizeIdx];
  const currentEditorFrame = editorFrames[editorFrameIndex] || createEditorFrame();
  const generatedAnimationCss = buildAnimationCss(editorFrames);
  const selectedEditorPose = getBonePose(currentEditorFrame, selectedBone);
  const selectedBoneLimits = getBoneLimits(selectedBone);
  const selectedBoneParent = BONE_PARENTS[selectedBone];

  const getEditorTargets = useCallback(() => {
    if (editorMoveMode === 'group' && BONE_GROUPS[selectedBone]) {
      return BONE_GROUPS[selectedBone];
    }
    return [selectedBone];
  }, [editorMoveMode, selectedBone]);

  const updateEditorPoses = useCallback((updates, recordHistory = true) => {
    setEditorFrames(frames => {
      if (recordHistory) {
        setEditorHistory(history => [...history.slice(-39), frames]);
      }
      return frames.map((frame, index) => {
        if (index !== editorFrameIndex) return frame;
        const constrainedUpdates = Object.fromEntries(
          Object.entries(updates).map(([boneKey, pose]) => [boneKey, clampBonePose(boneKey, pose)]),
        );
        return {
          ...frame,
          bones: {
            ...frame.bones,
            ...constrainedUpdates,
          },
        };
      });
    });
  }, [editorFrameIndex]);

  const undoEditorChange = useCallback(() => {
    setEditorHistory(history => {
      if (history.length === 0) return history;
      const previousFrames = history[history.length - 1];
      setEditorFrames(previousFrames);
      setEditorFrameIndex(index => Math.min(index, previousFrames.length - 1));
      return history.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const handleUndo = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && boneEditorOpen) {
        event.preventDefault();
        undoEditorChange();
      }
    };
    window.addEventListener('keydown', handleUndo);
    return () => window.removeEventListener('keydown', handleUndo);
  }, [boneEditorOpen, undoEditorChange]);

  const updateSelectedRotation = useCallback((rotation) => {
    const updates = {};
    getEditorTargets().forEach(boneKey => {
      const pose = getBonePose(currentEditorFrame, boneKey);
      updates[boneKey] = { ...pose, rotation: Number(rotation) };
    });
    updateEditorPoses(updates);
  }, [currentEditorFrame, getEditorTargets, updateEditorPoses]);

  const updateSelectedTranslation = (axis, value) => {
    const updates = {};
    getEditorTargets().forEach(boneKey => {
      const pose = getBonePose(currentEditorFrame, boneKey);
      updates[boneKey] = { ...pose, [axis]: Number(value) };
    });
    updateEditorPoses(updates);
  };

  const addEditorFrame = () => {
    setEditorFrames(frames => {
      setEditorHistory(history => [...history.slice(-39), frames]);
      const source = frames[editorFrameIndex] || createEditorFrame();
      const nextFrames = [...frames, { bones: { ...source.bones } }];
      setEditorFrameIndex(nextFrames.length - 1);
      return nextFrames;
    });
  };

  const deleteEditorFrame = () => {
    if (editorFrames.length === 1) return;
    setEditorHistory(history => [...history.slice(-39), editorFrames]);
    setEditorFrames(frames => frames.filter((_, index) => index !== editorFrameIndex));
    setEditorFrameIndex(index => Math.max(0, Math.min(index, editorFrames.length - 2)));
  };

  const copyAnimationCss = async () => {
    try {
      await navigator.clipboard.writeText(generatedAnimationCss);
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 1800);
    } catch (error) {
      console.error('Could not copy animation CSS:', error);
    }
  };

  const getBoneStyle = boneKey => {
    const pose = getBonePose(currentEditorFrame, boneKey);
    return {
      '--editor-transform': formatPreviewTransform(boneKey, pose),
    };
  };

  const getBoneClassName = (boneKey, className) => {
    const selected = boneEditorOpen && selectedBone === boneKey;
    return `${className} bone-editor-bone${selected ? ' bone-editor-selected' : ''}`;
  };

  const handleBonePointerDown = (event, boneKey) => {
    if (!boneEditorOpen || !horseRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    setSelectedBone(boneKey);
    const rect = horseRef.current.getBoundingClientRect();
    const targets = editorMoveMode === 'group' && BONE_GROUPS[boneKey]
      ? BONE_GROUPS[boneKey]
      : [boneKey];
    setEditorHistory(history => [...history.slice(-39), editorFrames]);
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      width: rect.width,
      height: rect.height,
      targets,
      frame: currentEditorFrame,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleBonePointerMove = event => {
    const drag = dragRef.current;
    if (!drag) return;
    event.preventDefault();
    const dx = (event.clientX - drag.startX) / drag.width;
    const dy = (event.clientY - drag.startY) / drag.height;
    const updates = {};
    drag.targets.forEach(boneKey => {
      const pose = getBonePose(drag.frame, boneKey);
      updates[boneKey] = { ...pose, x: pose.x + dx, y: pose.y + dy };
    });
    updateEditorPoses(updates, false);
  };

  const stopBoneDrag = () => {
    dragRef.current = null;
  };

  /* ── Spritesheet export ──────────────────────────────── */

  const exportSpritesheet = useCallback(async () => {
    if (!captureRef.current || !horseRef.current || exporting) return;
    setExporting(true);
    setExportProgress('Preparing…');

    /* overlay to mask visual disruption while resizing */
    const overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:999;' +
      'display:flex;align-items:center;justify-content:center;' +
      'color:white;font:600 22px Inter,sans-serif;letter-spacing:1px;';
    overlay.textContent = '⏳ Exporting spritesheet…';
    document.body.appendChild(overlay);

    try {
      const wrap = captureRef.current;
      const horse = horseRef.current;
      const duration = mode.dur;
      const numFrames = frameCount;
      const { fontSize, w, h } = spriteSize;

      /* save originals */
      const origWrapCSS = wrap.style.cssText;
      const origHorseCSS = horse.style.cssText;

      /* resize for export — fixed px so sprites are consistent */
      wrap.style.cssText = `
        width:${w}px; height:${h}px;
        font-size:${fontSize}px;
        position:fixed; top:0; left:0; z-index:-1;
        display:flex; align-items:center; justify-content:center;
        background:transparent;
      `;
      horse.style.marginTop = '0';
      horse.style.setProperty('--speed', mode.speed);

      /* let layout settle */
      void wrap.offsetHeight;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

      /* read every element's current animation-delay */
      const allEls = [horse, ...horse.querySelectorAll('*')];
      const origDelays = allEls.map(
        el => parseFloat(getComputedStyle(el).animationDelay) || 0,
      );

      const frameDataUrls = [];

      for (let i = 0; i < numFrames; i++) {
        const pct = Math.round(((i + 1) / numFrames) * 100);
        setExportProgress(`Frame ${i + 1}/${numFrames}  (${pct}%)`);
        overlay.textContent = `⏳ Capturing frame ${i + 1} / ${numFrames}…`;

        const seekTime = (i / numFrames) * duration;

        /* pause + seek by overriding the --delay custom property       *
         * Horse.css declares: animation-delay: var(--delay,0s)!important *
         * so setting --delay on each element controls the seek position  */
        allEls.forEach((el, idx) => {
          el.style.setProperty('--delay', `${origDelays[idx] - seekTime}s`);
          el.style.animationPlayState = 'paused';
        });

        void wrap.offsetHeight;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        await new Promise(r => setTimeout(r, 60));

        const dataUrl = await toPng(wrap, { backgroundColor: null, pixelRatio: 1 });
        frameDataUrls.push(dataUrl);
      }

      /* restore everything */
      allEls.forEach(el => {
        el.style.removeProperty('--delay');
        el.style.animationPlayState = '';
      });
      wrap.style.cssText = origWrapCSS;
      horse.style.cssText = origHorseCSS;
      horse.style.setProperty('--speed', mode.speed);

      /* combine frames into a horizontal strip */
      overlay.textContent = '🖼️ Building spritesheet…';
      setExportProgress('Building spritesheet…');

      if (frameDataUrls.length > 0) {
        const firstImg = await loadImage(frameDataUrls[0]);
        const fw = firstImg.width;
        const fh = firstImg.height;

        const canvas = document.createElement('canvas');
        canvas.width = fw * numFrames;
        canvas.height = fh;
        const ctx = canvas.getContext('2d');

        for (let i = 0; i < frameDataUrls.length; i++) {
          const img = await loadImage(frameDataUrls[i]);
          ctx.drawImage(img, i * fw, 0);
        }

        const link = document.createElement('a');
        link.download = `horse-${animation}-${numFrames}f-spritesheet.png`;
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setExportProgress('✅ Done!');
      setTimeout(() => setExportProgress(''), 2500);
    } catch (err) {
      console.error('Spritesheet export failed:', err);
      setExportProgress(`❌ ${err.message}`);
      setTimeout(() => setExportProgress(''), 5000);
    } finally {
      document.body.removeChild(overlay);
      setExporting(false);
    }
  }, [animation, frameCount, mode, spriteSize, exporting]);

  /* ── Render ──────────────────────────────────────────── */

  const showDust = animation === 'run';

  return (
    <>
      <div className="horse-container">
        <input type="checkbox" id="toggle" />

        <label htmlFor="toggle">
          {/* floor — always visible for grounding */}
          <div className="floor" />

          {/* capture wrapper — fills viewport, centres horse */}
          <div ref={captureRef} className="horse-capture-wrapper">
            <div
              ref={horseRef}
              className={`horse-anim ${mode.cssClass}${boneEditorOpen ? ' bone-editor-active' : ''}`}
              style={{ '--speed': mode.speed }}
              onPointerMove={handleBonePointerMove}
              onPointerUp={stopBoneDrag}
              onPointerCancel={stopBoneDrag}
              onClick={boneEditorOpen ? event => {
                event.preventDefault();
                event.stopPropagation();
              } : undefined}
            >
              {/* ── right legs (behind body) ── */}
              <div className={getBoneClassName('front-right', 'front-leg right')} style={getBoneStyle('front-right')} onPointerDown={event => handleBonePointerDown(event, 'front-right')}>
                <div className={getBoneClassName('front-right-shoulder', 'shoulder')} style={getBoneStyle('front-right-shoulder')} onPointerDown={event => handleBonePointerDown(event, 'front-right-shoulder')}>
                  <div className={getBoneClassName('front-right-upper', 'upper')} style={getBoneStyle('front-right-upper')} onPointerDown={event => handleBonePointerDown(event, 'front-right-upper')}>
                    <div className={getBoneClassName('front-right-knee', 'knee')} style={getBoneStyle('front-right-knee')} onPointerDown={event => handleBonePointerDown(event, 'front-right-knee')}>
                      <div className={getBoneClassName('front-right-lower', 'lower')} style={getBoneStyle('front-right-lower')} onPointerDown={event => handleBonePointerDown(event, 'front-right-lower')}>
                        <div className={getBoneClassName('front-right-ankle', 'ankle')} style={getBoneStyle('front-right-ankle')} onPointerDown={event => handleBonePointerDown(event, 'front-right-ankle')}>
                          <div className={getBoneClassName('front-right-foot', 'foot')} style={getBoneStyle('front-right-foot')} onPointerDown={event => handleBonePointerDown(event, 'front-right-foot')}>
                            <div className={getBoneClassName('front-right-hoof', 'hoof')} style={getBoneStyle('front-right-hoof')} onPointerDown={event => handleBonePointerDown(event, 'front-right-hoof')} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className={getBoneClassName('back-right', 'back-leg right')} style={getBoneStyle('back-right')} onPointerDown={event => handleBonePointerDown(event, 'back-right')}>
                <div className={getBoneClassName('back-right-top', 'top')} style={getBoneStyle('back-right-top')} onPointerDown={event => handleBonePointerDown(event, 'back-right-top')}>
                  <div className={getBoneClassName('back-right-thigh', 'thigh')} style={getBoneStyle('back-right-thigh')} onPointerDown={event => handleBonePointerDown(event, 'back-right-thigh')}>
                    <div className={getBoneClassName('back-right-lower-leg', 'lower-leg')} style={getBoneStyle('back-right-lower-leg')} onPointerDown={event => handleBonePointerDown(event, 'back-right-lower-leg')}>
                      <div className={getBoneClassName('back-right-foot', 'foot')} style={getBoneStyle('back-right-foot')} onPointerDown={event => handleBonePointerDown(event, 'back-right-foot')}>
                        <div className={getBoneClassName('back-right-hoof', 'hoof')} style={getBoneStyle('back-right-hoof')} onPointerDown={event => handleBonePointerDown(event, 'back-right-hoof')} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── tail ── */}
              <div className={getBoneClassName('tail', 'tail')} style={getBoneStyle('tail')} onPointerDown={event => handleBonePointerDown(event, 'tail')}>
                <div className="nub">
                  <div className="horse-section"><div className="horse-section"><div className="horse-section"><div className="horse-section"><div className="horse-section"><div className="horse-section"><div className="horse-section"><div className="horse-section last"></div></div></div></div></div></div></div></div>
                </div>
              </div>

              {/* ── body ── */}
              <div className={getBoneClassName('body', 'body')} style={getBoneStyle('body')} onPointerDown={event => handleBonePointerDown(event, 'body')}>
                <div className="horse-section"><div className="horse-section"><div className="horse-section"><div className="horse-section"><div className="horse-section last"></div></div></div></div></div>
                <div className="back-side"></div>
              </div>

              {/* ── neck ── */}
              <div className={getBoneClassName('neck', 'neck')} style={getBoneStyle('neck')} onPointerDown={event => handleBonePointerDown(event, 'neck')}>
                <div className="under"></div>
                <div className="front"></div>
                <div className="base"></div>
                <div className="top"></div>
                <div className="shoulder"></div>
              </div>

              {/* ── left legs (in front of body) ── */}
              <div className={getBoneClassName('front-left', 'front-leg left')} style={getBoneStyle('front-left')} onPointerDown={event => handleBonePointerDown(event, 'front-left')}>
                <div className={getBoneClassName('front-left-shoulder', 'shoulder')} style={getBoneStyle('front-left-shoulder')} onPointerDown={event => handleBonePointerDown(event, 'front-left-shoulder')}>
                  <div className={getBoneClassName('front-left-upper', 'upper')} style={getBoneStyle('front-left-upper')} onPointerDown={event => handleBonePointerDown(event, 'front-left-upper')}>
                    <div className={getBoneClassName('front-left-knee', 'knee')} style={getBoneStyle('front-left-knee')} onPointerDown={event => handleBonePointerDown(event, 'front-left-knee')}>
                      <div className={getBoneClassName('front-left-lower', 'lower')} style={getBoneStyle('front-left-lower')} onPointerDown={event => handleBonePointerDown(event, 'front-left-lower')}>
                        <div className={getBoneClassName('front-left-ankle', 'ankle')} style={getBoneStyle('front-left-ankle')} onPointerDown={event => handleBonePointerDown(event, 'front-left-ankle')}>
                          <div className={getBoneClassName('front-left-foot', 'foot')} style={getBoneStyle('front-left-foot')} onPointerDown={event => handleBonePointerDown(event, 'front-left-foot')}>
                            <div className={getBoneClassName('front-left-hoof', 'hoof')} style={getBoneStyle('front-left-hoof')} onPointerDown={event => handleBonePointerDown(event, 'front-left-hoof')} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className={getBoneClassName('back-left', 'back-leg left')} style={getBoneStyle('back-left')} onPointerDown={event => handleBonePointerDown(event, 'back-left')}>
                <div className={getBoneClassName('back-left-top', 'top')} style={getBoneStyle('back-left-top')} onPointerDown={event => handleBonePointerDown(event, 'back-left-top')}>
                  <div className={getBoneClassName('back-left-thigh', 'thigh')} style={getBoneStyle('back-left-thigh')} onPointerDown={event => handleBonePointerDown(event, 'back-left-thigh')}>
                    <div className={getBoneClassName('back-left-lower-leg', 'lower-leg')} style={getBoneStyle('back-left-lower-leg')} onPointerDown={event => handleBonePointerDown(event, 'back-left-lower-leg')}>
                      <div className={getBoneClassName('back-left-foot', 'foot')} style={getBoneStyle('back-left-foot')} onPointerDown={event => handleBonePointerDown(event, 'back-left-foot')}>
                        <div className={getBoneClassName('back-left-hoof', 'hoof')} style={getBoneStyle('back-left-hoof')} onPointerDown={event => handleBonePointerDown(event, 'back-left-hoof')} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── head ── */}
              <div className={getBoneClassName('head', 'head')} style={getBoneStyle('head')} onPointerDown={event => handleBonePointerDown(event, 'head')}>
                <div className="skull"></div>
                <div className="nose"></div>
                <div className="face"></div>
                <div className="lip"></div>
                <div className="jaw"></div>
                <div className="chin"></div>
                <div className="ear"></div>
                <div className="eye"></div>
              </div>
            </div>
          </div>

          {/* dust particles — only when moving */}
          {showDust && (
            <>
              <div className="dust front">
                {[...Array(30)].map((_, i) => (
                  <div key={`f-${i}`} className="particle" />
                ))}
              </div>
              <div className="dust back">
                {[...Array(30)].map((_, i) => (
                  <div key={`b-${i}`} className="particle" />
                ))}
              </div>
            </>
          )}
        </label>
      </div>

      <button
        className={`bone-editor-toggle ${boneEditorOpen ? 'bone-editor-toggle-active' : ''}`}
        onClick={() => setBoneEditorOpen(open => !open)}
      >
        {boneEditorOpen ? 'Close Bone Editor' : 'Open Bone Editor'}
      </button>

      {boneEditorOpen && (
        <aside className="bone-editor-panel">
          <div className="bone-editor-heading">
            <div>
              <strong>Bone Animation</strong>
              <span>Drag the selected bone, then add pose points.</span>
            </div>
            <span className="bone-editor-frame-count">{editorFrames.length} points</span>
          </div>

          <div className="bone-editor-row">
            <label>
              Bone
              <select value={selectedBone} onChange={event => setSelectedBone(event.target.value)}>
                {Object.entries(BONE_DEFS).map(([boneKey, bone]) => (
                  <option key={boneKey} value={boneKey}>{bone.label}</option>
                ))}
              </select>
            </label>
            <label>
              Move
              <select value={editorMoveMode} onChange={event => setEditorMoveMode(event.target.value)}>
                <option value="group">Chain / group</option>
                <option value="single">Single bone</option>
              </select>
            </label>
          </div>

          <div className="bone-editor-joint-info">
            <span>Parent: {selectedBoneParent ? BONE_DEFS[selectedBoneParent]?.label || selectedBoneParent : 'Root'}</span>
            <span>Limits: ±{selectedBoneLimits.x} X · ±{selectedBoneLimits.y} Y · ±{selectedBoneLimits.rotation}°</span>
          </div>

          <div className="bone-editor-frame-controls">
            <button type="button" onClick={undoEditorChange} disabled={editorHistory.length === 0}>Undo</button>
            <button type="button" onClick={() => setEditorFrameIndex(index => Math.max(0, index - 1))}>Previous</button>
            <span>Point {editorFrameIndex + 1} / {editorFrames.length}</span>
            <button type="button" onClick={() => setEditorFrameIndex(index => Math.min(editorFrames.length - 1, index + 1))}>Next</button>
            <button type="button" className="bone-editor-add" onClick={addEditorFrame}>Add point</button>
            <button type="button" onClick={deleteEditorFrame} disabled={editorFrames.length === 1}>Delete</button>
          </div>

          <div className="bone-editor-sliders">
            <label>
              X <output>{selectedEditorPose.x.toFixed(3)}</output>
              <input type="range" min={-selectedBoneLimits.x} max={selectedBoneLimits.x} step="0.005" value={selectedEditorPose.x} onChange={event => updateSelectedTranslation('x', event.target.value)} />
            </label>
            <label>
              Y <output>{selectedEditorPose.y.toFixed(3)}</output>
              <input type="range" min={-selectedBoneLimits.y} max={selectedBoneLimits.y} step="0.005" value={selectedEditorPose.y} onChange={event => updateSelectedTranslation('y', event.target.value)} />
            </label>
            <label>
              Rotation <output>{selectedEditorPose.rotation}deg</output>
              <input type="range" min={-selectedBoneLimits.rotation} max={selectedBoneLimits.rotation} step="1" value={selectedEditorPose.rotation} onChange={event => updateSelectedRotation(event.target.value)} />
            </label>
          </div>

          <div className="bone-editor-css-heading">
            <strong>Generated CSS</strong>
            <button type="button" onClick={copyAnimationCss}>{copiedCss ? 'Copied' : 'Copy CSS'}</button>
          </div>
          <textarea className="bone-editor-css" value={generatedAnimationCss} readOnly spellCheck="false" />
        </aside>
      )}

      {/* ── Mode indicator (top) ── */}
      <div className="mode-indicator">
        🐴 {animation.toUpperCase()}
      </div>

      {/* ── Floating controls (bottom) ── */}
      <div className="horse-controls-panel">
        {/* animation buttons */}
        <div className="ctrl-group">
          <button
            className={`ctrl-btn ${boneEditorOpen ? 'ctrl-btn-active' : ''}`}
            onClick={() => setBoneEditorOpen(open => !open)}
          >
            Bone Editor
          </button>
          {Object.entries(ANIM_MODES).map(([key, cfg]) => (
            <button
              key={key}
              className={`ctrl-btn ${animation === key ? 'ctrl-btn-active' : ''}`}
              onClick={() => setAnimation(key)}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <div className="ctrl-divider" />

        {/* export controls */}
        <div className="ctrl-group">
          <div className="frame-control">
            <span>Frames: {frameCount}</span>
            <input
              type="range"
              min={4}
              max={24}
              step={1}
              value={frameCount}
              onChange={e => setFrameCount(+e.target.value)}
            />
          </div>

          <select
            className="size-select"
            value={spriteSizeIdx}
            onChange={e => setSpriteSizeIdx(+e.target.value)}
          >
            {SPRITE_SIZES.map((s, i) => (
              <option key={i} value={i}>
                {s.label} ({s.w}×{s.h})
              </option>
            ))}
          </select>

          <button
            className="export-btn"
            onClick={exportSpritesheet}
            disabled={exporting}
          >
            {exporting ? exportProgress : '📦 Export Spritesheet'}
          </button>
        </div>
      </div >

      <style>{EXTRA_CSS}</style>
    </>
  );
};

export default CreatureViewer;

/* ═══════════════════════════════════════════════════════════
   EXTRA CSS — controls, idle & eat keyframes
   ═══════════════════════════════════════════════════════════ */

const EXTRA_CSS = `
/* ── Capture wrapper (fills viewport, centres horse) ───── */
.horse-capture-wrapper {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0; left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.horse-capture-wrapper .horse-anim {
  pointer-events: auto;
}

/* ── Bone animation editor ────────────────────────────── */
.bone-editor-toggle {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 120;
  padding: 9px 14px;
  border: 1px solid rgba(255,255,255,0.18);
  border-radius: 9px;
  background: rgba(12, 12, 22, 0.88);
  color: #e0e4ef;
  cursor: pointer;
  font: 600 12px 'Inter','Segoe UI',Arial,sans-serif;
}
.bone-editor-toggle-active {
  background: #4857a8;
  border-color: #6b7cdf;
  color: white;
}
.bone-editor-panel {
  position: fixed;
  top: 66px;
  right: 20px;
  width: min(390px, calc(100vw - 40px));
  max-height: calc(100vh - 170px);
  overflow: auto;
  z-index: 115;
  padding: 16px;
  border: 1px solid rgba(255,255,255,0.14);
  border-radius: 14px;
  background: rgba(12, 12, 22, 0.94);
  box-shadow: 0 12px 44px rgba(0,0,0,0.48);
  color: #e0e4ef;
  font: 12px 'Inter','Segoe UI',Arial,sans-serif;
}
.bone-editor-heading,
.bone-editor-css-heading,
.bone-editor-row,
.bone-editor-frame-controls {
  display: flex;
  align-items: center;
  gap: 9px;
}
.bone-editor-heading,
.bone-editor-css-heading {
  justify-content: space-between;
}
.bone-editor-heading {
  margin-bottom: 14px;
}
.bone-editor-heading strong,
.bone-editor-css-heading strong {
  display: block;
  color: white;
  font-size: 13px;
}
.bone-editor-heading span {
  display: block;
  margin-top: 3px;
  color: #929bb0;
  font-size: 11px;
}
.bone-editor-frame-count {
  color: #8da1ff !important;
  white-space: nowrap;
}
.bone-editor-row > label {
  flex: 1;
}
.bone-editor-panel label {
  display: grid;
  gap: 5px;
  color: #a8b0c4;
}
.bone-editor-panel select,
.bone-editor-panel button {
  min-height: 32px;
  border: 1px solid rgba(255,255,255,0.13);
  border-radius: 7px;
  background: rgba(255,255,255,0.08);
  color: #e0e4ef;
  font: inherit;
}
.bone-editor-panel select {
  padding: 0 8px;
}
.bone-editor-panel option {
  background: #1a1f2e;
}
.bone-editor-panel button {
  padding: 0 9px;
  cursor: pointer;
  white-space: nowrap;
}
.bone-editor-panel button:hover {
  background: rgba(255,255,255,0.16);
}
.bone-editor-panel button:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
.bone-editor-frame-controls {
  flex-wrap: wrap;
  margin: 14px 0;
}
.bone-editor-frame-controls span {
  min-width: 76px;
  color: #cdd2e0;
  text-align: center;
}
.bone-editor-frame-controls .bone-editor-add {
  background: #2d6b3f;
  border-color: #3a8a52;
}
.bone-editor-joint-info {
  display: grid;
  gap: 3px;
  margin: 10px 0;
  padding: 8px 9px;
  border-left: 2px solid #6b7cdf;
  background: rgba(107,124,223,0.08);
  color: #a8b0c4;
  font-size: 11px;
}
.bone-editor-sliders {
  display: grid;
  gap: 10px;
  padding: 12px 0;
  border-top: 1px solid rgba(255,255,255,0.1);
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
.bone-editor-sliders label {
  grid-template-columns: 1fr auto;
}
.bone-editor-sliders input {
  grid-column: 1 / -1;
  width: 100%;
  accent-color: #6b7cdf;
}
.bone-editor-sliders output {
  color: #8da1ff;
  font-variant-numeric: tabular-nums;
}
.bone-editor-css-heading {
  margin: 13px 0 7px;
}
.bone-editor-css-heading button {
  min-height: 28px;
  background: #4857a8;
  border-color: #6b7cdf;
}
.bone-editor-css {
  display: block;
  width: 100%;
  min-height: 150px;
  box-sizing: border-box;
  resize: vertical;
  padding: 9px;
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 7px;
  background: #090b12;
  color: #b8c4ff;
  font: 11px/1.45 Consolas,'Courier New',monospace;
}
.bone-editor-active .bone-editor-bone {
  cursor: grab;
  touch-action: none;
  animation: none !important;
  transform: var(--editor-transform) !important;
}
.bone-editor-active .bone-editor-bone:active {
  cursor: grabbing;
}
.bone-editor-active .bone-editor-selected {
  outline: 2px solid rgba(141,161,255,0.9);
  outline-offset: 2px;
}

/* ── Mode indicator ────────────────────────────────────── */
.mode-indicator {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 28px;
  background: rgba(12, 12, 22, 0.7);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 24px;
  border: 1px solid rgba(255,255,255,0.1);
  color: #e0e4ef;
  font: 600 15px 'Inter','Segoe UI',Arial,sans-serif;
  letter-spacing: 3px;
  text-transform: uppercase;
  z-index: 100;
  pointer-events: none;
  user-select: none;
}

/* ── Controls panel (bottom bar) ───────────────────────── */
.horse-controls-panel {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 14px 22px;
  background: rgba(12, 12, 22, 0.88);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-radius: 18px;
  border: 1px solid rgba(255,255,255,0.1);
  z-index: 100;
  font-family: 'Inter','Segoe UI',Arial,sans-serif;
  color: white;
  box-shadow: 0 8px 40px rgba(0,0,0,0.45);
}

.ctrl-group {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.ctrl-btn {
  padding: 9px 18px;
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 10px;
  color: #cdd2e0;
  cursor: pointer;
  font: 600 13px inherit;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.ctrl-btn:hover {
  background: rgba(255,255,255,0.16);
  color: #fff;
}
.ctrl-btn-active {
  background: #4857a8 !important;
  border-color: #6b7cdf !important;
  color: #fff !important;
  box-shadow: 0 0 16px rgba(72,87,168,0.45);
}

.ctrl-divider {
  width: 1px;
  height: 38px;
  background: rgba(255,255,255,0.12);
  flex-shrink: 0;
}

.frame-control {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #a8b0c4;
}
.frame-control input[type="range"] {
  width: 80px;
  accent-color: #6b7cdf;
}

.size-select {
  padding: 7px 10px;
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 8px;
  color: #cdd2e0;
  font: 12px inherit;
  cursor: pointer;
  outline: none;
}
.size-select option {
  background: #1a1f2e;
  color: #e0e4ef;
}

.export-btn {
  padding: 9px 18px;
  background: #2d6b3f;
  border: 1px solid #3a8a52;
  border-radius: 10px;
  color: white;
  cursor: pointer;
  font: 600 13px inherit;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.export-btn:hover {
  background: #3a8a52;
}
.export-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* ═══════════════════════════════════════════════════════════
   IDLE KEYFRAMES — gentle breathing, no leg movement
   ═══════════════════════════════════════════════════════════ */

@keyframes body-idle {
  0%, 100% { transform: rotate(3deg) translatey(-1%); }
  50%      { transform: rotate(2deg) translatey(1%); }
}
@keyframes head-idle {
  0%, 100% { transform: rotate(-42deg) translatex(-2%) translatey(15%); }
  30%      { transform: rotate(-40deg) translatex(0%)  translatey(18%); }
  70%      { transform: rotate(-44deg) translatex(-3%) translatey(13%); }
}
@keyframes neck-idle {
  0%, 100% { transform: scaleX(1) rotate(42deg) translatex(0%) translatey(-5%); }
  50%      { transform: scaleX(1) rotate(40deg) translatex(1%) translatey(-3%); }
}
@keyframes tail-idle {
  0%, 100% { transform: rotate(-8deg)  translatex(-5%) translatey(28%); }
  33%      { transform: rotate(-14deg) translatex(-8%) translatey(22%); }
  66%      { transform: rotate(-4deg)  translatex(-3%) translatey(32%); }
}
@keyframes ear-idle {
  0%, 70%, 100% { transform: rotate(15deg); }
  75%           { transform: rotate(32deg); }
  80%           { transform: rotate(8deg);  }
  85%           { transform: rotate(28deg); }
  95%           { transform: rotate(15deg); }
}
@keyframes tail-section-idle {
  0%, 100% { transform: rotate(8deg);  }
  50%      { transform: rotate(-3deg); }
}

.animate-idle .body                  { animation: body-idle         3s   ease-in-out infinite; }
.animate-idle .head                  { animation: head-idle         4s   ease-in-out infinite; }
.animate-idle .neck                  { animation: neck-idle         3.5s ease-in-out infinite; }
.animate-idle .tail                  { animation: tail-idle         2.5s ease-in-out infinite; }
.animate-idle .ear                   { animation: ear-idle          6s   ease-in-out infinite; }
.animate-idle .tail .horse-section   { animation: tail-section-idle 3s   ease-in-out infinite; }

/* ═══════════════════════════════════════════════════════════
   EAT KEYFRAMES — head lowered, chewing, standing still
   ═══════════════════════════════════════════════════════════ */

@keyframes body-eat {
  0%, 33.3%, 66.7%, 100% { transform: rotate(0deg) translatex(0%) translatey(0%); }
}
@keyframes head-eat {
  0%       { transform: rotate(-112deg) translatex(-10.851%) translatey(48.685%); }
  33.3%    { transform: rotate(-88deg) translatex(-10.851%) translatey(34.500%); }
  66.7%    { transform: rotate(-88deg) translatex(-13.727%) translatey(21.186%); }
  100%     { transform: rotate(-80deg) translatex(-13.727%) translatey(21.500%); }
}
@keyframes neck-eat {
  0%       { transform: rotate(-41deg) translatex(-0.654%) translatey(-1.987%); }
  33.3%    { transform: rotate(-20deg) translatex(-0.654%) translatey(-1.987%); }
  66.7%, 100% { transform: rotate(2deg) translatex(-0.654%) translatey(-1.987%); }
}

.animate-eat .body                  { animation: body-eat          2.5s linear infinite; }
.animate-eat .head                  { animation: head-eat          2.5s ease-in-out infinite; }
.animate-eat .neck                  { animation: neck-eat          2.5s ease-in-out infinite; }
.animate-eat .tail                  { animation: none; }
.animate-eat .ear                   { animation: none; }
.animate-eat .tail .horse-section   { animation: none; }
`;