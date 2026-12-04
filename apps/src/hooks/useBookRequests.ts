'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type CreateBookRequestPayload,
  type CreateBookRequestResult,
  createBookRequest,
} from '../services/book-requests.service';

export type { CreateBookRequestPayload, CreateBookRequestResult };

export function useCreateBookRequest() {
  const queryClient = useQueryClient();
  return useMutation<
    CreateBookRequestResult,
    unknown,
    CreateBookRequestPayload & { idempotencyKey?: string }
  >({
    mutationFn: ({ idempotencyKey, ...payload }) => createBookRequest(payload, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.bookRequests });
    },
  });
}
