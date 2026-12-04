'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { extractApiError } from '@/lib/axios';
import {
  DROPBOX_APP_KEY,
  GOOGLE_API_KEY,
  GOOGLE_CLIENT_ID,
  loadExternalScript,
} from '@/lib/cloud-pickers';
import { useImportMediaUrl, useUploadMediaFile } from '@/hooks/useMediaUpload';

declare global {
  interface Window {
    gapi?: {
      load: (api: string, callback: () => void) => void;
    };
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
      picker?: {
        PickerBuilder: new () => {
          addView: (view: unknown) => unknown;
          setOAuthToken: (token: string) => unknown;
          setDeveloperKey: (key: string) => unknown;
          setCallback: (cb: (data: { action: string; docs?: Array<{ id: string }> }) => void) => unknown;
          build: () => { setVisible: (visible: boolean) => void };
        };
        DocsView: new (viewId?: unknown) => {
          setMimeTypes: (mimeTypes: string) => unknown;
        };
        ViewId: { DOCS_IMAGES: unknown };
        Action: { PICKED: string };
      };
    };
    Dropbox?: {
      choose: (options: {
        success: (files: Array<{ link: string; name: string }>) => void;
        cancel?: () => void;
        linkType: 'direct' | 'preview';
        multiselect?: boolean;
        extensions?: string[];
      }) => void;
    };
  }
}

export function useMediaPickerActions({
  folder,
  maxFileSizeBytes,
  onUploaded,
  onClose,
}: {
  folder: string;
  maxFileSizeBytes: number;
  onUploaded: (publicUrl: string) => void;
  onClose: () => void;
}) {
  const [cloudBusy, setCloudBusy] = useState(false);
  const [externalUrl, setExternalUrl] = useState('');
  const uploadFileMutation = useUploadMediaFile();
  const importUrlMutation = useImportMediaUrl();

  const busy = cloudBusy || uploadFileMutation.isPending || importUrlMutation.isPending;

  const uploadLocalFile = async (file: File) => {
    if (file.size > maxFileSizeBytes) {
      toast.error(`Maximum file size is ${Math.round(maxFileSizeBytes / 1_000_000)} MB.`);
      return;
    }
    try {
      const data = await uploadFileMutation.mutateAsync({ file, folder });
      onUploaded(data.url);
      toast.success('Image compressed to WebP and saved.');
      onClose();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload image to server.'));
    }
  };

  const importFromUrl = async (url: string, bearerToken?: string) => {
    if (!url.trim()) return;
    try {
      const data = await importUrlMutation.mutateAsync({ url, folder, bearerToken });
      onUploaded(data.url);
      toast.success('Image imported and saved to server.');
      setExternalUrl('');
      onClose();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to import image from URL.'));
    } finally {
      setCloudBusy(false);
    }
  };

  const handleOpenGoogleDrivePicker = async () => {
    if (!GOOGLE_CLIENT_ID || !GOOGLE_API_KEY) {
      toast.error('Set NEXT_PUBLIC_GOOGLE_API_KEY in .env.local to enable Google Picker.');
      return;
    }
    setCloudBusy(true);
    try {
      await Promise.all([
        loadExternalScript('https://apis.google.com/js/api.js'),
        loadExternalScript('https://accounts.google.com/gsi/client'),
      ]);
      await new Promise<void>((resolve) => window.gapi?.load('picker', () => resolve()));

      const tokenClient = window.google?.accounts?.oauth2?.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/drive.readonly',
        callback: (tokenResp) => {
          if (!tokenResp.access_token || !window.google?.picker) {
            setCloudBusy(false);
            toast.error('Failed to obtain Google Drive access permission.');
            return;
          }
          const accessToken = tokenResp.access_token;
          const view = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS_IMAGES);
          view.setMimeTypes('image/png,image/jpeg,image/jpg,image/webp');
          const builder = new window.google.picker.PickerBuilder();
          builder.addView(view);
          builder.setOAuthToken(accessToken);
          builder.setDeveloperKey(GOOGLE_API_KEY);
          builder.setCallback((data) => {
            if (data.action === window.google?.picker?.Action.PICKED && data.docs?.[0]?.id) {
              void importFromUrl(
                `https://www.googleapis.com/drive/v3/files/${data.docs[0].id}?alt=media`,
                accessToken
              );
            } else {
              setCloudBusy(false);
            }
          });
          builder.build().setVisible(true);
        },
      });
      tokenClient?.requestAccessToken({ prompt: '' });
    } catch (err) {
      setCloudBusy(false);
      toast.error(err instanceof Error ? err.message : 'Failed to open Google Drive Picker.');
    }
  };

  const handleOpenDropboxChooser = async () => {
    if (!DROPBOX_APP_KEY) {
      toast.error('Set NEXT_PUBLIC_DROPBOX_APP_KEY in .env.local to enable Dropbox Chooser.');
      return;
    }
    setCloudBusy(true);
    try {
      await loadExternalScript('https://www.dropbox.com/static/api/2/dropins.js', {
        id: 'dropboxjs',
        'data-app-key': DROPBOX_APP_KEY,
      });
      if (!window.Dropbox?.choose) {
        setCloudBusy(false);
        toast.error('Dropbox Chooser SDK is not ready yet.');
        return;
      }
      window.Dropbox.choose({
        linkType: 'direct',
        multiselect: false,
        extensions: ['.png', '.jpg', '.jpeg', '.webp'],
        success: (files) => {
          if (files[0]?.link) void importFromUrl(files[0].link);
          else setCloudBusy(false);
        },
        cancel: () => setCloudBusy(false),
      });
    } catch (err) {
      setCloudBusy(false);
      toast.error(err instanceof Error ? err.message : 'Failed to open Dropbox Chooser.');
    }
  };

  return {
    busy,
    externalUrl,
    setExternalUrl,
    uploadLocalFile,
    importFromUrl,
    handleOpenGoogleDrivePicker,
    handleOpenDropboxChooser,
  };
}

