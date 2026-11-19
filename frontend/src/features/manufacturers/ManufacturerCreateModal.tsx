import {
  ReferenceCreateModal,
  type ReferenceCreateModalProps,
} from "@/features/reference-data/ReferenceCreateModal";

export function ManufacturerCreateModal(props: ReferenceCreateModalProps) {
  return <ReferenceCreateModal {...props} resource="manufacturer" />;
}
