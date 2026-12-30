"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, RotateCcw, Undo2 } from "lucide-react";

interface KanjiPracticeCanvasProps {
  character: string;
}

type Point = { x: number; y: number };
type Stroke = Point[];

export function KanjiPracticeCanvas({ character }: KanjiPracticeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [showGuide, setShowGuide] = useState(true);
  const drawingRef = useRef(false);
  const activeStrokeRef = useRef<Stroke>([]);

  // Reset canvas whenever the selected Kanji changes
  useEffect(() => {
    setStrokes([]);
    activeStrokeRef.current = [];
    drawingRef.current = false;
  }, [character]);

  const redraw = useCallback((allStrokes: Stroke[], current?: Stroke) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 220;
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // Draw dashed crosshair guides
    ctx.save();
    ctx.strokeStyle = "rgba(128, 128, 128, 0.28)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
    ctx.restore();

    // Draw strokes
    const isDark =
      typeof document !== "undefined" &&
      document.documentElement.getAttribute("data-theme") === "dark";
    ctx.strokeStyle = isDark ? "#f4f3ef" : "#1c1917";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const list = current && current.length > 0 ? [...allStrokes, current] : allStrokes;
    for (const stroke of list) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      if (stroke.length === 1) {
        ctx.lineTo(stroke[0].x + 0.5, stroke[0].y + 0.5);
      } else {
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
      }
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    redraw(strokes);
  }, [strokes, redraw]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>): Point {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 220,
      y: ((e.clientY - rect.top) / rect.height) * 220,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    activeStrokeRef.current = [pt];
    redraw(strokes, activeStrokeRef.current);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const pt = getPoint(e);
    activeStrokeRef.current.push(pt);
    redraw(strokes, activeStrokeRef.current);
  }

  function handlePointerUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const finished = [...activeStrokeRef.current];
    activeStrokeRef.current = [];
    if (finished.length > 0) {
      setStrokes((prev) => [...prev, finished]);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2.5">
      <div className="flex w-[220px] items-center justify-between text-[12px]" style={{ color: "var(--text-muted)" }}>
        <span>Tập viết tay</span>
        <span className="font-mono-num">{strokes.length} nét</span>
      </div>

      <div
        className="relative h-[220px] w-[220px] overflow-hidden rounded-xl select-none"
        style={{
          backgroundColor: "var(--bg-page)",
          border: "1px solid var(--border-strong)",
        }}
      >
        {showGuide && (
          <div
            aria-hidden="true"
            className="font-jp pointer-events-none absolute inset-0 flex items-center justify-center text-[168px] leading-none"
            style={{ color: "var(--text-muted)", opacity: 0.16 }}
          >
            {character}
          </div>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 h-[220px] w-[220px] cursor-crosshair touch-none"
        />
      </div>

      <div className="flex w-[220px] items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => setShowGuide((g) => !g)}
          className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg text-[12px]"
          style={{
            backgroundColor: "var(--bg-raised)",
            color: "var(--text-secondary)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          {showGuide ? <EyeOff size={13} strokeWidth={1.5} /> : <Eye size={13} strokeWidth={1.5} />}
          <span>{showGuide ? "Ẩn mẫu" : "Hiện mẫu"}</span>
        </button>
        <button
          type="button"
          disabled={strokes.length === 0}
          onClick={() => setStrokes((prev) => prev.slice(0, -1))}
          title="Hoàn tác 1 nét"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg disabled:opacity-40"
          style={{
            backgroundColor: "var(--bg-raised)",
            color: "var(--text-secondary)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <Undo2 size={13} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          disabled={strokes.length === 0}
          onClick={() => setStrokes([])}
          title="Xóa trắng"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg disabled:opacity-40"
          style={{
            backgroundColor: "var(--bg-raised)",
            color: "var(--text-secondary)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <RotateCcw size={13} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
