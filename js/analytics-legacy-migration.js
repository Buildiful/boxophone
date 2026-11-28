/* Migrate the original explicit Boxophone consent preference into the shared v2 format.
 * The shared analytics module remains unmodified. No network requests are made here. */
(() => {
  'use strict';
  if(location.hostname!=='buildiful.github.io')return;
  const legacy='buildiful_analytics_consent_v1', current='buildiful.analytics.v2.choice';
  const now=Date.now(), maxAge=365*24*60*60*1000;
  try{
    const saved=JSON.parse(localStorage.getItem(current)||'null');
    if(saved?.version===2&&['granted','denied'].includes(saved.value)&&Number.isFinite(saved.at)&&saved.at<=now&&now-saved.at<=maxAge)return;
    const old=JSON.parse(localStorage.getItem(legacy)||'null');
    if(!['allow','decline'].includes(old?.choice))return;
    const at=Date.parse(old.recordedAt);
    if(!Number.isFinite(at)||at>now||now-at>maxAge)return;
    localStorage.setItem(current,JSON.stringify({value:old.choice==='allow'?'granted':'denied',at,version:2}));
  }catch{/* Storage can be unavailable. Shared module handles the default policy. */}
})();
