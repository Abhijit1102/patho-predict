"use client";

import { GeneBounds, GeneDetailsFromSearch } from "@/types/genome";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  JSX,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { getNucleotideColorClass } from "@/lib/utils";

export function GeneSequence({
  geneBounds,
  geneDetail,
  startPosition,
  endPosition,
  onStartPositionChange,
  onEndPositionChange,
  sequenceData,
  sequenceRange,
  isLoading,
  error,
  onSequenceLoadRequest,
  onSequenceClick,
  maxViewRange,
}: {
  geneBounds: GeneBounds | null;
  geneDetail: GeneDetailsFromSearch | null;
  startPosition: string;
  endPosition: string;
  onStartPositionChange: (value: string) => void;
  onEndPositionChange: (value: string) => void;
  sequenceData: string;
  sequenceRange: { start: number; end: number } | null;
  isLoading: boolean;
  error: string | null;
  onSequenceLoadRequest: () => void;
  onSequenceClick: (position: number, nucleotide: string) => void;
  maxViewRange: number;
}) {
  /* ---------------- STATE ---------------- */

  const [sliderValues, setSliderValues] = useState({ start: 0, end: 100 });
  const [isDraggingStart, setIsDraggingStart] = useState(false);
  const [isDraggingEnd, setIsDraggingEnd] = useState(false);
  const [isDraggingRange, setIsDraggingRange] = useState(false);
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);
  const [mousePosition, setMousePosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const sliderRef = useRef<HTMLDivElement>(null);

  const dragStart = useRef<{
    mouseX: number;
    startPos: number;
    endPos: number;
  } | null>(null);

  /* ---------------- REFS FOR DRAG (always current, never stale) ----------- */

  const startPositionRef = useRef(startPosition);
  const endPositionRef = useRef(endPosition);
  const geneBoundsRef = useRef(geneBounds);

  // Keep refs in sync with latest props on every render
  useEffect(() => {
    startPositionRef.current = startPosition;
  }, [startPosition]);

  useEffect(() => {
    endPositionRef.current = endPosition;
  }, [endPosition]);

  useEffect(() => {
    geneBoundsRef.current = geneBounds;
  }, [geneBounds]);

  /* ---------------- RANGE SIZE ---------------- */

  const currentRangeSize = useMemo(() => {
    const start = parseInt(startPosition);
    const end = parseInt(endPosition);
    return isNaN(start) || isNaN(end) || end < start ? 0 : end - start;
  }, [startPosition, endPosition]);

  /* ---------------- SYNC SLIDER FROM POSITIONS ---------------- */

  useEffect(() => {
    if (!geneBounds) return;

    const minBound = Math.min(geneBounds.min, geneBounds.max);
    const maxBound = Math.max(geneBounds.min, geneBounds.max);
    const totalSize = maxBound - minBound;

    const startNumber = parseInt(startPosition);
    const endNumber = parseInt(endPosition);

    if (isNaN(startNumber) || isNaN(endNumber) || totalSize <= 0) {
      setSliderValues({ start: 0, end: 100 });
      return;
    }

    const startPercent = ((startNumber - minBound) / totalSize) * 100;
    const endPercent = ((endNumber - minBound) / totalSize) * 100;

    setSliderValues({
      start: Math.max(0, Math.min(startPercent, 100)),
      end: Math.max(0, Math.min(endPercent, 100)),
    });
  }, [startPosition, endPosition, geneBounds]);

  /* ---------------- MOUSE MOVE ---------------- */

  // Stable refs for callbacks so the event listeners never need to be
  // torn down and re-registered just because positions changed.
  const onStartPositionChangeRef = useRef(onStartPositionChange);
  const onEndPositionChangeRef = useRef(onEndPositionChange);
  const onSequenceLoadRequestRef = useRef(onSequenceLoadRequest);

  useEffect(() => { onStartPositionChangeRef.current = onStartPositionChange; }, [onStartPositionChange]);
  useEffect(() => { onEndPositionChangeRef.current = onEndPositionChange; }, [onEndPositionChange]);
  useEffect(() => { onSequenceLoadRequestRef.current = onSequenceLoadRequest; }, [onSequenceLoadRequest]);

  // isDragging state in refs so the single mousemove handler always sees current value
  const isDraggingStartRef = useRef(false);
  const isDraggingEndRef = useRef(false);
  const isDraggingRangeRef = useRef(false);

  useEffect(() => { isDraggingStartRef.current = isDraggingStart; }, [isDraggingStart]);
  useEffect(() => { isDraggingEndRef.current = isDraggingEnd; }, [isDraggingEnd]);
  useEffect(() => { isDraggingRangeRef.current = isDraggingRange; }, [isDraggingRange]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!sliderRef.current || !geneBoundsRef.current) return;
      if (!isDraggingStartRef.current && !isDraggingEndRef.current && !isDraggingRangeRef.current) return;

      const bounds = geneBoundsRef.current;
      const rect = sliderRef.current.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      const clampedPercent = Math.max(0, Math.min(percent, 1));

      const minBound = Math.min(bounds.min, bounds.max);
      const maxBound = Math.max(bounds.min, bounds.max);
      const geneSize = maxBound - minBound;

      const newPosition = Math.round(minBound + clampedPercent * geneSize);

      // ✅ Always read latest values from refs — never stale
      const currentStart = parseInt(startPositionRef.current);
      const currentEnd = parseInt(endPositionRef.current);

      /* ---- START HANDLE ---- */
      if (isDraggingStartRef.current) {
        if (!isNaN(currentEnd) && newPosition < currentEnd) {
          onStartPositionChangeRef.current(String(newPosition));
        }
      }

      /* ---- END HANDLE ---- */
      else if (isDraggingEndRef.current) {
        if (!isNaN(currentStart) && newPosition > currentStart) {
          onEndPositionChangeRef.current(String(newPosition));
        }
      }

      /* ---- RANGE DRAG ---- */
      else if (isDraggingRangeRef.current && dragStart.current) {
        const pixelDelta = e.clientX - dragStart.current.mouseX;
        const bpPerPixel = geneSize / rect.width;
        const bpDelta = Math.round(pixelDelta * bpPerPixel);

        let newStart = dragStart.current.startPos + bpDelta;
        let newEnd = dragStart.current.endPos + bpDelta;

        const rangeSize = dragStart.current.endPos - dragStart.current.startPos;

        if (newStart < minBound) {
          newStart = minBound;
          newEnd = minBound + rangeSize;
        }
        if (newEnd > maxBound) {
          newEnd = maxBound;
          newStart = maxBound - rangeSize;
        }

        onStartPositionChangeRef.current(String(newStart));
        onEndPositionChangeRef.current(String(newEnd));
      }
    };

    const handleMouseUp = () => {
      if (isDraggingStartRef.current || isDraggingEndRef.current || isDraggingRangeRef.current) {
        startTransition(() => {
          onSequenceLoadRequestRef.current();
        });
      }

      setIsDraggingStart(false);
      setIsDraggingEnd(false);
      setIsDraggingRange(false);
      dragStart.current = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  // ✅ Empty deps — registered once, never torn down/re-registered.
  //    All mutable values are read from refs inside the handler.
  }, []);

  /* ---------------- HANDLERS ---------------- */

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, handle: "start" | "end") => {
      e.preventDefault();
      if (handle === "start") {
        isDraggingStartRef.current = true;
        isDraggingEndRef.current = false;
        setIsDraggingStart(true);
        setIsDraggingEnd(false);
      } else {
        isDraggingEndRef.current = true;
        isDraggingStartRef.current = false;
        setIsDraggingEnd(true);
        setIsDraggingStart(false);
      }
    },
    []
  );

  const handleRangeMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    if (!sliderRef.current || !geneBoundsRef.current) return;

    // ✅ Read from refs — guaranteed current at mousedown time
    const startNumber = parseInt(startPositionRef.current);
    const endNumber = parseInt(endPositionRef.current);
    if (isNaN(startNumber) || isNaN(endNumber)) return;

    dragStart.current = {
      mouseX: e.clientX,
      startPos: startNumber,
      endPos: endNumber,
    };

    isDraggingRangeRef.current = true;
    setIsDraggingRange(true);
  }, []);

  /* ---------------- FORMATTED SEQUENCE ---------------- */

  const formattedSequence = useMemo(() => {
    if (!sequenceData || !sequenceRange) return null;

    const BASES_PER_LINE = 150;
    const lines: JSX.Element[] = [];

    for (let i = 0; i < sequenceData.length; i += BASES_PER_LINE) {
      const lineStartPosition = sequenceRange.start + i;
      const chunk = sequenceData.substring(i, i + BASES_PER_LINE);
      const colorizedChars: JSX.Element[] = [];

      for (let j = 0; j < chunk.length; j++) {
        const nucleotide = chunk[j] || "";
        const nucleotidePosition = sequenceRange.start + i + j;
        const color = getNucleotideColorClass(nucleotide);

        colorizedChars.push(
          <span
            key={`${i}-${j}`}
            onClick={() => onSequenceClick(nucleotidePosition, nucleotide)}
            onMouseEnter={(e) => {
              setHoverPosition(nucleotidePosition);
              setMousePosition({ x: e.clientX, y: e.clientY });
            }}
            onMouseMove={(e) => {
              setMousePosition({ x: e.clientX, y: e.clientY });
            }}
            onMouseLeave={() => {
              setHoverPosition(null);
              setMousePosition(null);
            }}
            className={`${color} group relation cursor-pointer`}
          >
            {nucleotide}
          </span>
        );
      }

      lines.push(
        <div key={i} className="flex">
          <div className="mr-2 w-20 text-right text-gray-500 select-none">
            {lineStartPosition.toLocaleString()}
          </div>
          <div className="flex-1 tracking-wide">{colorizedChars}</div>
        </div>
      );
    }

    return lines;
  }, [sequenceData, sequenceRange, onSequenceClick]);

  /* ---------------- UI ---------------- */

  return (
    <Card className="gap-0 border-none bg-white py-0 shadow-sm">
      <CardHeader className="pt-4 pb-2">
        <CardTitle className="text-sm font-normal text-[#3c4f3d]">
          Gene Sequence
        </CardTitle>
      </CardHeader>

      <CardContent className="pb-4">
        {geneBounds && (
          <div className="mb-4 flex flex-col">
            <div className="mb-2 flex flex-col items-center justify-between text-sm sm:flex-row">
              <span className="text-[#3c4f3d]">
                {Math.min(geneBounds.min, geneBounds.max).toLocaleString()}
              </span>

              <span className="text-[#3c4f3d]">
                {parseInt(startPosition || "0").toLocaleString()} —{" "}
                {parseInt(endPosition || "0").toLocaleString()} (
                {currentRangeSize.toLocaleString()} bp)
              </span>

              <span className="text-[#3c4f3d]">
                {Math.max(geneBounds.min, geneBounds.max).toLocaleString()}
              </span>
            </div>

            {/* SLIDER */}
            <div className="relative h-6 w-full cursor-ew-resize select-none">
              <div ref={sliderRef} className="relative h-6 w-full">
                {/* Track */}
                <div className="absolute top-1/2 h-2 w-full -translate-y-1/2 rounded-full bg-[#e9eeea]" />

                {/* Visible range */}
                <div
                  className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#3c4f3d] pointer-events-none"
                  style={{
                    left: `${sliderValues.start}%`,
                    width: `${Math.max(sliderValues.end - sliderValues.start, 0.3)}%`,
                  }}
                />

                {/* Invisible grab zone */}
                <div
                  className="absolute top-1/2 h-8 -translate-y-1/2 cursor-grab active:cursor-grabbing"
                  style={{
                    left: `${sliderValues.start}%`,
                    width: `${Math.max(sliderValues.end - sliderValues.start, 2)}%`,
                  }}
                  onMouseDown={handleRangeMouseDown}
                />

                {/* Start handle */}
                <div
                  className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#3c4f3d] bg-white shadow"
                  style={{ left: `${sliderValues.start}%` }}
                  onMouseDown={(e) => handleMouseDown(e, "start")}
                />

                {/* End handle */}
                <div
                  className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#3c4f3d] bg-white shadow"
                  style={{ left: `${sliderValues.end}%` }}
                  onMouseDown={(e) => handleMouseDown(e, "end")}
                />
              </div>
            </div>

            {/* Position Control */}
            <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#3c4f3d]/70">Start:</span>
                <Input
                  value={startPosition}
                  onChange={(e) => onStartPositionChange(e.target.value)}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="h-7 w-full border-[#3c4f3d]/10 text-xs sm:w-28"
                />
              </div>

              <Button
                size="sm"
                disabled={isLoading}
                onClick={onSequenceLoadRequest}
                className="h-7 w-full cursor-pointer bg-[#3c4f3d] text-xs text-white hover:bg-[#3c4f3d]/90 sm:w-auto"
              >
                {isLoading ? "Loading..." : "Load sequence"}
              </Button>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#3c4f3d]/70">End:</span>
                <Input
                  value={endPosition}
                  onChange={(e) => onEndPositionChange(e.target.value)}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="h-7 w-full border-[#3c4f3d]/10 text-xs sm:w-28"
                />
              </div>
            </div>
          </div>
        )}

        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="text-[#3c4f3d]/70">
            {geneDetail?.genomicinfo?.[0]?.strand === "+"
              ? "Forward strand (5' -> 3')"
              : geneDetail?.genomicinfo?.[0]?.strand === "-"
                ? "Reverse strand (3' <- 5')"
                : "Strand information not available"}
          </span>
          <span className="text-[#3c4f3d]/70">
            Maximum window size: {maxViewRange.toLocaleString()} bp
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="w-full rounded-md bg-[#e9eeea]/50">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-5 animate-spin rounded-full border-2 border-gray-300 border-t-[#3d4f3d]" />
            </div>
          ) : sequenceData ? (
            <div className="h-64 overflow-x-auto overflow-y-auto">
              <pre className="font-medium text-sm leading-relaxed">
                {formattedSequence}
              </pre>
            </div>
          ) : (
            <div className="py-8">
              <p className="text-center text-sm text-[#3c4f3d]/60">
                {error ? "Error loading sequence" : "No sequence data loaded."}
              </p>
            </div>
          )}
        </div>

        {hoverPosition !== null && mousePosition !== null && (
          <div
            className="pointer-events-none fixed z-50 rounded bg-[#3c4d3d] px-2 py-1 text-xs text-white shadow-md"
            style={{
              top: mousePosition.y - 30,
              left: mousePosition.x,
              transform: "translateX(-50%)",
            }}
          >
            Position: {hoverPosition.toLocaleString()}
          </div>
        )}

        <div className="mt-3 flex items-center gap-4">
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded-full bg-red-600" />
            <span className="text-xs text-[#3c4d3d]/70">A</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded-full bg-blue-600" />
            <span className="text-xs text-[#3c4d3d]/70">T</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded-full bg-green-600" />
            <span className="text-xs text-[#3c4d3d]/70">G</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded-full bg-amber-600" />
            <span className="text-xs text-[#3c4d3d]/70">C</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}