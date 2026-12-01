import { redirect } from 'next/navigation';

// Preserve the existing admin preview URL without maintaining two intros.
export default function IntroPage() {
  redirect('/');
}
