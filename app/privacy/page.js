import Legal, { policyMeta } from "@/components/legal/Legal";

export const metadata = policyMeta("privacy");

export default function Page() {
  return <Legal k="privacy" />;
}
