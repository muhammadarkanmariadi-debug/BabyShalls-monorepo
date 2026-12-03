import { permanentRedirect } from 'next/navigation';

export default function BookRequestRedirect() {
  permanentRedirect('/request-a-book');
}
