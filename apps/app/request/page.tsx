import { permanentRedirect } from 'next/navigation';

export default function RequestRedirect() {
  permanentRedirect('/request-a-book');
}
