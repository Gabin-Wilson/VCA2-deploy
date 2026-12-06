import { getCurrentAccount } from "@/lib/accounts/session";

import { AccountMenuPopover } from "./account-menu-popover";

/**
 * Account button of the site header. Reads the session, so it must render under
 * `<Suspense>`; the header gives it a placeholder of the same size.
 */
export async function AccountMenu() {
  const account = await getCurrentAccount();
  return <AccountMenuPopover account={account ? { displayName: account.displayName } : null} />;
}
