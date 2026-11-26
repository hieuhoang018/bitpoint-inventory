import {
  ReferenceCreateModal,
  type ReferenceCreateModalProps,
} from "@/features/reference-data/ReferenceCreateModal";

export function DeviceTypeCreateModal(props: ReferenceCreateModalProps) {
  return <ReferenceCreateModal {...props} resource="device type" />;
}
