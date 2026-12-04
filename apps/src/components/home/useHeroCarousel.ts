'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type React from 'react';

const SWIPE_THRESHOLD_PX = 50;

/** Manages autoplay, pointer swipe/drag, and keyboard slide controls for HeroSection. */
export function useHeroCarousel(slideCount: number) {
  const [activeDot, setActiveDot] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);

  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const isHorizontalDragRef = useRef<boolean | null>(null);

  const safeIndex = slideCount > 0 ? ((activeDot % slideCount) + slideCount) % slideCount : 0;

  const goToSlide = useCallback(
    (index: number) => {
      if (slideCount <= 1) return;
      setActiveDot(((index % slideCount) + slideCount) % slideCount);
    },
    [slideCount]
  );

  const goToPrev = useCallback(() => goToSlide(safeIndex - 1), [goToSlide, safeIndex]);
  const goToNext = useCallback(() => goToSlide(safeIndex + 1), [goToSlide, safeIndex]);

  useEffect(() => {
    if (slideCount <= 1 || isHovered || isDragging) return;
    const timer = setInterval(() => {
      setActiveDot((prev) => (prev + 1) % slideCount);
    }, 5000);
    return () => clearInterval(timer);
  }, [slideCount, isHovered, isDragging, safeIndex]);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (slideCount <= 1) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target as HTMLElement | null;
    if (target?.closest('a, button')) return;

    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    isHorizontalDragRef.current = null;
    setIsDragging(true);
    setDragOffset(0);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDragging || dragStartXRef.current === null || dragStartYRef.current === null) return;

    const deltaX = e.clientX - dragStartXRef.current;
    const deltaY = e.clientY - dragStartYRef.current;

    if (isHorizontalDragRef.current === null && (Math.abs(deltaX) > 6 || Math.abs(deltaY) > 6)) {
      isHorizontalDragRef.current = Math.abs(deltaX) >= Math.abs(deltaY);
    }

    if (isHorizontalDragRef.current) {
      setDragOffset(deltaX);
    }
  };

  const finishDrag = (e?: React.PointerEvent<HTMLElement>) => {
    if (!isDragging) return;

    if (e && e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (isHorizontalDragRef.current && Math.abs(dragOffset) >= SWIPE_THRESHOLD_PX) {
      if (dragOffset < 0) goToNext();
      else goToPrev();
    }

    dragStartXRef.current = null;
    dragStartYRef.current = null;
    isHorizontalDragRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (slideCount <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToNext();
    }
  };

  return {
    safeIndex,
    isDragging,
    dragOffset,
    setIsHovered,
    goToSlide,
    goToPrev,
    goToNext,
    handlePointerDown,
    handlePointerMove,
    finishDrag,
    handleKeyDown,
  };
}

