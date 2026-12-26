import type { CipherMode } from "../../../shared/types/cipher";

export const dhHistoryOperations = {
  validate_params: "Kiểm tra tham số",
  generate_params: "Sinh tham số",
  generate_keypair: "Sinh cặp khóa",
  derive_shared_secret: "Tính bí mật chung",
  exchange: "Trao đổi khóa",
} as const;
export type DhHistoryOperation = keyof typeof dhHistoryOperations;
export type HistoryOperation = CipherMode | DhHistoryOperation;
