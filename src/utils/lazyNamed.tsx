import React, { lazy, useState } from 'react';

type PreloadableComponent<P extends object> = React.FC<P> & { preload: () => Promise<unknown> };

/**
 * A component whose code downloads separately from the first page. After `preload()` has
 * finished it renders synchronously, which printing relies on; before that it suspends.
 */
export function lazyNamed<P extends object>(
  load: () => Promise<React.ComponentType<P>>
): PreloadableComponent<P> {
  let Loaded: React.ComponentType<P> | null = null;
  const loadOnce = async () => {
    Loaded = await load();
    return { default: Loaded };
  };
  const Lazy = lazy(loadOnce) as unknown as React.ComponentType<P>;

  const Component = (props: P) => {
    // Fixed at mount: switching later would remount the component and drop its state
    const [Impl] = useState<React.ComponentType<P>>(() => Loaded ?? Lazy);
    return <Impl {...props} />;
  };
  Component.preload = () => (Loaded ? Promise.resolve() : loadOnce());
  return Component;
}
