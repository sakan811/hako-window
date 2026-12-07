export interface NpcPose {
  x: number
  z: number
  yaw: number
  moving: boolean
}

/** Live NPC poses written each frame in useFrame so FX (breath), the camera follow and the dev hook can read them without React re-renders. */
export const npcPoses = new Map<string, NpcPose>()
