import { StarknetInjectedWallet } from "@starknet-io/get-starknet-wallet-standard";

const REGISTER_WALLET_EVENT = "wallet-standard:register-wallet";

/**
 * get-starknet scans window.starknet* only once, at load. Wallets that inject later (Ready on
 * Android, Bramble, Fordefi, ...) are missed, so the connect drawer rescans every
 * window.starknet* key each time it opens and registers what it finds. Already-listed wallets
 * are deduped by id in the drawer.
 */
const STARKNET_WINDOW_KEY_PREFIX = "starknet";

const STARKNET_WINDOW_OBJECT_KEYS = [
  "id",
  "name",
  "version",
  "icon",
  "request",
  "on",
  "off",
] as const;

type RegisterWalletCallback = (api: {
  register: (wallet: unknown) => void;
}) => void;

const announced = new Set<string>();

function isStarknetWindowObject(value: unknown) {
  if (typeof value !== "object" || value === null) return false;
  return STARKNET_WINDOW_OBJECT_KEYS.every((key) => key in value);
}

export function announceLateInjectedWallets() {
  if (typeof window === "undefined") return;

  const keys = Object.getOwnPropertyNames(window).filter((key) =>
    key.startsWith(STARKNET_WINDOW_KEY_PREFIX),
  );

  for (const key of keys) {
    if (announced.has(key)) continue;

    let wallet: unknown;
    try {
      wallet = (window as unknown as Record<string, unknown>)[key];
    } catch {
      continue; // throwing getter
    }
    if (!isStarknetWindowObject(wallet)) continue;

    announced.add(key);

    const detail: RegisterWalletCallback = ({ register }) =>
      register(new StarknetInjectedWallet(wallet as never));
    window.dispatchEvent(new CustomEvent(REGISTER_WALLET_EVENT, { detail }));
  }
}
