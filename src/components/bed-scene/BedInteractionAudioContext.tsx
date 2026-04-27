"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

type BedInteractionAudioContextValue = {
  /** 用户在本轮物理里第一次按下拖动时调用，之后允许碰撞“砰”声 */
  armFromUserDrag: () => void;
  /** 未 arm 时（如刚切花型、场景刚 remount）不播放刚体碰撞音 */
  canPlayInteractionCollisionAudio: () => boolean;
};

const BedInteractionAudioContext =
  createContext<BedInteractionAudioContextValue | null>(null);

export function BedInteractionAudioProvider({
  physicsKey,
  children,
}: {
  /** 与 Physics 的 key 一致，变化时重新静音直到用户再次拖动 */
  physicsKey: string;
  children: ReactNode;
}) {
  const armedRef = useRef(false);
  useEffect(() => {
    armedRef.current = false;
  }, [physicsKey]);

  const armFromUserDrag = useCallback(() => {
    armedRef.current = true;
  }, []);

  const canPlayInteractionCollisionAudio = useCallback(
    () => armedRef.current,
    [],
  );

  const value = useMemo(
    () => ({ armFromUserDrag, canPlayInteractionCollisionAudio }),
    [armFromUserDrag, canPlayInteractionCollisionAudio],
  );

  return (
    <BedInteractionAudioContext.Provider value={value}>
      {children}
    </BedInteractionAudioContext.Provider>
  );
}

export function useBedInteractionAudio() {
  return useContext(BedInteractionAudioContext);
}
