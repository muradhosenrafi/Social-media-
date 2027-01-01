const reserved = new Map();
const cooldowns = new Map();
let queue = Promise.resolve();

export function dismissAd(id, delay) {
  cooldowns.set(id, Date.now() + delay);
}

export function releaseAds(ads) {
  ads.forEach((ad) => {
    const count = reserved.get(ad.id) || 0;
    if (count <= 1) reserved.delete(ad.id);
    else reserved.set(ad.id, count - 1);
  });
}

export function reserveAds(placement, responsive, count, extraExcluded = [], allowRepeat = false) {
  const task = queue.then(async () => {
    const now = Date.now();
    for (const [id, until] of cooldowns) if (until <= now) cooldowns.delete(id);
    const load = async (includeReserved) => {
      const exclude = [...new Set([...cooldowns.keys(), ...(includeReserved ? reserved.keys() : []), ...extraExcluded])].slice(-200);
      const params = new URLSearchParams({ placement });
      if (responsive && placement === "feed") params.set("responsive", "1");
      if (exclude.length) params.set("exclude", exclude.join(","));
      const response = await fetch(`/api/ads?${params}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error("Could not load ads.");
      return (data.ads || []).filter((ad) => ad?.id && !cooldowns.has(ad.id) && !extraExcluded.includes(ad.id) && (!includeReserved || !reserved.has(ad.id))).slice(0, count);
    };
    let ads = await load(true);
    if (!ads.length && allowRepeat) ads = await load(false);
    ads.forEach((ad) => reserved.set(ad.id, (reserved.get(ad.id) || 0) + 1));
    return ads;
  });
  queue = task.catch(() => {});
  return task;
}
