import Legal, { policyMeta } from "@/components/legal/Legal";

export const metadata = policyMeta("terms");

export default function Page() {
  return <Legal k="terms" />;
}
