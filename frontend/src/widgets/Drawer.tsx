"use client";

import { Modal, type OverlayProps } from "./Modal";

export function Drawer(props: OverlayProps) {
  return <Modal {...props} variant="side" />;
}
