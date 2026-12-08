# Run inside Documents\endless-roads:  powershell -ExecutionPolicy Bypass -File .\apply-all.ps1
# Safe to run twice. Each edit is skipped if already done; stops if anchor text is missing.
$p = Join-Path (Get-Location).Path 'index.html'
$t = [IO.File]::ReadAllText($p)
function Edit($old, $new, $done) {
  if ($script:t.Contains($done)) { Write-Host "skip (already done): $done"; return }
  $n = ([regex]::Matches($script:t, [regex]::Escape($old))).Count
  if ($n -ne 1) { Write-Host "STOP: expected 1 match, found $n for: $old"; exit 1 }
  $script:t = $script:t.Replace($old, $new); Write-Host "ok: $done"
}
# --- Phase 1 hooks (render through the effects composer) ---
Edit 'if(paused){renderer.render(scene,camera);return}' 'if(paused){RENDER();return}' 'if(paused){RENDER();return}'
Edit 'renderer.render(scene,camera)}' 'RENDER()}' ' RENDER()}'
Edit "setLevel(level);`$('lv').value=level;" "let RENDER=()=>renderer.render(scene,camera);window.__er={THREE,renderer,scene,camera,sun,hemi,sky,road,terrain,pines,bushes,grass,farG,stems,heads,rt,sunDir,get lowQ(){return lowQ}};import('./phase1.js?v=2').then(m=>{const r=m.init(window.__er);if(r)RENDER=r}).catch(e=>console.warn('Phase 1 effects off:',e));setLevel(level);`$('lv').value=level;" 'window.__er='
# --- Phase 2: more car shapes + chosen car from the garage ---
Edit 'sport:{L:4.1,belt:.95,roof:1.42,ws:[.85,.2],rw:[-1.45,-1.75],hood:.9,trunk:.95,nose:.66}};' 'sport:{L:4.1,belt:.95,roof:1.42,ws:[.85,.2],rw:[-1.45,-1.75],hood:.9,trunk:.95,nose:.66},muscle:{L:4.8,belt:.98,roof:1.38,ws:[.75,.15],rw:[-1.3,-1.9],hood:1,trunk:1,nose:.7,W:1.95},hatch:{L:3.9,belt:.95,roof:1.5,ws:[.85,.5],rw:[-1.15,-1.6],hood:.82,trunk:1.15,nose:.58},pickup:{L:5.3,belt:1.15,roof:1.85,ws:[.9,.35],rw:[-.6,-.75],hood:1.05,trunk:.95,nose:.8,W:2},super:{L:4.5,belt:.85,roof:1.15,ws:[1,-.1],rw:[-.9,-1.6],hood:.72,trunk:.88,nose:.5,W:2}};' 'muscle:{L:4.8'
Edit 'pcar=buildCar(TY.sport,PALS[0],2)' "CT=(()=>{try{const c=localStorage.getItem('er_car');return TY[c]?c:'sport'}catch(e){return'sport'}})(),pcar=buildCar(TY[CT],PALS[0],CT==='sport'?2:1)" 'CT=(()=>'
# --- Phases 2-4: expose telemetry and load the extras module ---
Edit 'get lowQ(){return lowQ}};' "get lowQ(){return lowQ},CT,carRoot,car,pos:P,get tel(){return{v,s,d,vmax,state,level,goal,traffic,steer,paused,dead:state==='dead',up:!!(keys.arrowup||keys.w),dn:!!(keys.arrowdown||keys.s||keys[' '])}}};import('./phases234.js?v=2').then(x=>x.init(window.__er)).catch(e=>console.warn('Extras off:',e));" 'phases234.js'
[IO.File]::WriteAllText($p, $t, (New-Object Text.UTF8Encoding $false))
Write-Host 'DONE. index.html patched.'
