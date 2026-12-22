import Legal, { policyMeta } from "@/components/legal/Legal";

export const metadata = policyMeta("refund");

export default function Page() {
  return <Legal k="refund" />;
}
