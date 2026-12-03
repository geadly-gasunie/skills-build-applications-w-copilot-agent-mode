import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type ApiDataState<T> = {
  data: T | undefined;
  loading: boolean;
  error: string | undefined;
};

export function useApiData<T>(path: string): ApiDataState<T> {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    setData(undefined);
    setError(undefined);
    setLoading(true);

    getJson<T>(path)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'The API request failed.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path]);

  return { data, loading, error };
}
