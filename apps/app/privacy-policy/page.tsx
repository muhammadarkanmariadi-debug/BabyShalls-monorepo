import { redirect } from 'next/navigation';

export default function PrivacyPolicyRedirectPage() {
  redirect('/terms-and-policy#privacy-policy');
}

