import {hypnosisQuadrants} from './data';
import {draculaStartingHP,preparationCards,facilities,startingEncounterMix,encounterNames,visitTheMarketText,darkInfluenceText} from './data';
import {OnlinePlay, OnlineBanner, type OnlineGame} from './online-client';
import {PhaseIndicator} from './PhaseIndicator';
import {PlayerPortrait} from './PlayerPortrait';
import {CardName} from './CardName';
import {resolutionView} from './resolution';
import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {preparationTrashes,prideDestinations,equipmentCombatUsers,facilityUnavailable, isOpenLocation, canCycleDraculaCombat, canUseEscapeMove, pendingEncounterCard, canSwapBetween, hiddenSwapName, draculaBaseStrength, draculaCombatTargets, combatCardStrength, investigationReview, isBasicHunterCard, itemAllyTargets, correspondencePartners, groupPassagePartners, cardPhase, dispatchTargets, dispatchDestinations, searchPeek, canPlayStandard, alliesAt, canPlaceAlly, maxHP, removableEquipment, wraithDestinations, wraithPeek, calendarLabel, darkness, canTradeCard, tradePartners, visionCities, visionPeek, medicalTargets, hypnosisChoices, hp, nextCombatPlayer, combatParticipants, combatCardAllowed, escapeDestinations, active, createSetup, parseSave, reduce, canPlaceEncounter, canUseMarket, draculaLocation, visibleDraculaLocation, validDestination, type Action, type State} from './engine';
import {cards,cities,hunters,hunterMarket,draculaMarket} from './data';
import {cardArt} from './card-art';
import './style.css';
const KEY='night-hunt-stage1';
function equipmentLabel(id:string){const card=cards[id];const effects:string[]=[];
 if(card.discardStrength)effects.push(`+${card.strength} Str or discard for +${card.discardStrength} Str`);
 else if(card.strength)effects.push(`+${card.strength} Str`);
 if(card.encounterReduction)effects.push(`−${card.encounterReduction} encounter damage`);
 if(card.maxHP)effects.push(`+${card.maxHP} max/current HP on equip`);
 if(card.trashAfterCombat)effects.push('trash after combat');
 if(card.removesAnyAlly)effects.push('x-any Ally');
 if(card.removesAlly)effects.push(`x-${cards[card.removesAlly].name}`);
 return <><CardName id={id}/>{effects.length?' ('+effects.join(', ')+')':''}</>;
}
function playerLabel(s:State,p:State['players'][number]){return `${p.name} (${hp(s,p)}/${maxHP(s,p)})${p.side==='hunter'&&p.equipment.length?' (E)':''}`;}

function initial(){try {const saved=localStorage.getItem(KEY);if(saved){const state=parseSave(saved);try{localStorage.setItem(KEY,JSON.stringify(state));}catch{/* Keep loaded progress even if storage is full. */}return state;}return createSetup();}catch{return createSetup();}}
function App({online,openOnline}:{online?:OnlineGame;openOnline?:()=>void}){
 const [local,setS]=useState<State>(initial),[debug,setDebug]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[selection,setSelection]=useState([0,1,2,3]),[newCard,setNewCard]=useState('travel');

 const s=online?.match.state??local;
 const [view,setView]=useState(()=>active(s).id);
 const side=online?.match.side;
 const waiting=!!online&&(online.busy||online.match.actingSide!==side);
 const [passengers,setPassengers]=useState<string[]>([]);
 useEffect(()=>{setPassengers([]);},[s.pendingGroupPassage]);
 const p=active(s);
 const viewerSide=side??nextCombatPlayer(s)?.side??p.side;
 const shown=s.players.find(player=>player.id===view)??p;
 const canSeeHand=debug||shown.side===viewerSide;
 const draculaView=debug||(shown.side==='dracula'&&(side??p.side)==='dracula');
 // Follow turn changes so each player sees their own desk, including Dracula by Day and Night.
 useEffect(()=>{setView(p.id);},[p.id]);
 const combatChooser=nextCombatPlayer(s)?.id;
 useEffect(()=>{if(combatChooser)setView(combatChooser);else if(s.combat?.stage==='damage'||s.combat?.stage==='escape')setView('dracula');},[combatChooser,s.combat?.stage]);
 const darknessScore=darkness(s);
 const visibleDracula=visibleDraculaLocation(s,draculaView?'dracula':'',debug);
 const currentHP=hp(s,shown), maximumHP=maxHP(s,shown);
 const playerHealth=<p className={'player-health '+shown.side}>
  <span>HP:</span>
  <span className="hp-circles" role="img" aria-label={currentHP+' of '+maximumHP+' hit points'} title={currentHP+' / '+maximumHP+' HP'}>
   {Array.from({length:maximumHP},(_,i)=><span key={i} className={i<currentHP?'hp-circle filled':'hp-circle'} aria-hidden="true"/>)}
  </span>
  {shown.recovery!=='none'&&<span>· Exhausted ({shown.recovery})</span>}
 </p>;
 const cardCounts=<p>Hand: {shown.hand.length} · Draw: {shown.draw.length} · Discard: {shown.discard.length}</p>;
 const playerSelector=<div className="player-name"><label>Inspect player <select value={shown.id} onChange={e=>setView(e.target.value)}>{s.players.map(player=><option key={player.id} value={player.id}>{player.name}</option>)}</select></label>{(shown.id!==p.id||s.winner)&&<PlayerPortrait name={shown.name} exhausted={shown.side==='hunter'&&shown.recovery!=='none'}/>}</div>;
 function commit(next:State){setS(next);setError('');try{localStorage.setItem(KEY,JSON.stringify(next));setNotice('Progress saved locally.');}catch{setError('Browser storage is unavailable. Export a save to keep your progress.');}}
 function act(a:Action){if(online){online.submit(a);return;}try{commit(reduce(s,a));}catch(e){setError((e as Error).message);}}
 function exportSave(){const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='night-hunt-stage1.json';a.click();URL.revokeObjectURL(url);}
 if(s.setupIndex!==null&&s.setupIndex!==undefined)return <main><header><div><h1>The Night Hunt</h1><p>Choose starting locations</p><PrintLinks/></div>{openOnline&&<button onClick={openOnline}>Play online</button>}</header>{online&&<OnlineBanner game={online}/>}<section><h2 className="player-name"><span>{p.name}</span><PlayerPortrait name={p.name} exhausted={p.side==='hunter'&&p.recovery!=='none'}/></h2><p>Choose your {p.side==='dracula'?'hidden ':''}starting city.</p><p>{p.side==='hunter'?'Each Hunter chooses first, in selected-player order. Each Hunter after the first in a city adds one Brush with Darkness during setup.':'All Hunters have chosen. Dracula chooses last after seeing their positions. His city remains hidden when play begins.'}</p><ol>{s.players.filter(h=>h.side==='hunter').map(h=><li key={h.id}>{h.name}: {h.city<0?'Not chosen':cities[h.city]}</li>)}</ol><div className="map">{cities.map((city,i)=><div className="city" key={city}><strong>{city}</strong><small>Encounters: {(['encounter','fog','damaging'] as const).filter(kind=>startingEncounterMix[i][kind]>0).map(kind=>(startingEncounterMix[i][kind]+(kind==='encounter'?s.locations[i].deck.length-4:0))+' '+encounterNames[kind]).join(' · ')}</small>{s.players.filter(h=>h.side==='hunter'&&h.city===i).map(h=><span className="token" key={h.id}>{h.name}</span>)}<button disabled={waiting} onClick={()=>act({type:'chooseStart',player:p.id,city:i})}>Start in {city}</button></div>)}</div><p className="muted">Dracula secretly replaces one Brush with Darkness in his city. All encounter piles are shuffled after he chooses.</p></section><section>{playerSelector}{playerHealth}<p>Equipment: {shown.equipment.length?shown.equipment.map(id=><React.Fragment key={id}>{equipmentLabel(id)}</React.Fragment>):"None"}</p>{cardCounts}</section>{error&&<p role="alert">{error}</p>}{!online&&<button onClick={exportSave}>Export setup JSON</button>}<p role="status">{notice}</p></main>;
 return <main><header><div><p className="eyebrow">A playable rules laboratory</p><h1>The Night Hunt</h1><p>Darkness &amp; combat playtest</p><PrintLinks/></div>{!online&&<div className="buttons"><label className="toggle"><input type="checkbox" checked={debug} onChange={e=>setDebug(e.target.checked)}/> Debug mode</label>{openOnline&&<button onClick={openOnline}>Play online</button>}</div>}</header>
 {online&&<OnlineBanner game={online}/>}
 <aside className="scope">Encounter playtest: each city starts with four shuffled cards, plus one Brush with Darkness for every Hunter after the first stationed there during setup. Brush with Darkness deals 1 damage. Tragic Accident deals 2 damage. Fog forces a random discard. Discover Dracula to start a showdown. Dracula starts with {draculaStartingHP} HP and has a maximum of {s.config.draculaHP}. Hunters start with {s.config.hunterHP} HP. Damage equals the strength difference; Dracula wins ties. Exhausted Hunters lose equipment and non-basic cards, spend their next turn recovering, then return at full HP. Visit the Market. {cards.supply.description} Other card timing is provisionally day/night. Shared-device privacy handoffs are planned for a later stage.</aside>

 <div className="layout public-trackers"> <section className="darkness" aria-label="Darkness tracker"><h2>Darkness {darknessScore.total} / {s.config.darknessTarget}</h2><progress aria-label="Darkness toward Dracula victory" max={s.config.darknessTarget} value={Math.min(darknessScore.total,s.config.darknessTarget)}/><p>Permanent <strong>{darknessScore.accumulated}</strong> · Tied to Allies <strong>{darknessScore.allies}</strong></p><small>Deploy an Ally for +2. Removing it costs 1. Hunter exhaustion adds 1 permanent Darkness.</small></section><section className="maturation" aria-label="Vampire Maturation tracker"><h2>Vampire Maturation {s.maturation} / 7</h2><div className="maturation-track" aria-hidden="true">{Array.from({length:7},(_,i)=><span key={i} data-filled={i<s.maturation}>{i+1}</span>)}</div><p>{7-s.maturation} to next vampire · <strong>+3 permanent Darkness</strong></p></section><section className="dracula-health" aria-label="Dracula health tracker"><h2>Dracula HP {hp(s,s.players[4])} / {maxHP(s,s.players[4])}</h2><progress aria-label="Dracula remaining health" max={maxHP(s,s.players[4])} value={hp(s,s.players[4])}/><small>Hunters win when Dracula reaches 0 HP.</small></section></div>
 <fieldset className="play-area" disabled={waiting}>
 <section><h2 className="market-heading"><MarketIcon/>Marketplace<MarketIcon/><PhaseIndicator phase={s.phase}/></h2><p className="muted">Starts with 10 cards, replenishes at 3 cards.</p><p>Reserve {s.market.draw.length}  -  Discard {s.market.discard.length}  -  Denied {s.market.denied.length}</p><div className="market">{s.market.face.map((id,index)=><article className="card" data-market-style={cards[id].equipment ? "equipment" : cards[id].side} key={`${id}-${index}`}><strong><CardName id={id}/></strong><CardDescription card={cards[id]}/><small>{cards[id].side==='hunter'?'Hunter':'Dracula'}  -  {cards[id].ally?'Ally · '+cards[id].ally!.type:cards[id].item?'Item':cards[id].equipment?'Equipment':cards[id].event?'Event':cards[id].healCompanion?'Healing':cards[id].investigation?'Investigation':combatCardAllowed(id)?'Combat':cards[id].travel?'Travel':id.startsWith('dm-blood-')||id==='dm-midnight-ritual'?'Maturation':'Effect placeholder'}</small>{(debug||s.pendingSupply||s.pendingInfluence||s.pendingFortune>0)&&<div className="buttons">{s.pendingSupply&&s.phase==='night'&&!debug?<button onClick={()=>act({type:'market',index,mode:'refresh',player:p.id})}>Trash &amp; refill</button>:<><button disabled={debug?shown.side!==cards[id].side:!canUseMarket(s,id,'acquire')} onClick={()=>act({type:'market',index,mode:'acquire',player:debug?shown.id:p.id,debug})}>{cards[id].equipment||cards[id].item?'Acquire to discard':'Acquire'}</button>{cards[id].item&&(cards[id].removesAnyAlly||cards[id].removesAlly)&&itemAllyTargets(s,debug?shown:p,id).map(ally=><button key={ally.card} disabled={debug?shown.side!=='hunter'||shown.recovery!=='none':!canUseMarket(s,id,'acquire')} onClick={()=>act({type:'market',index,mode:'acquire',player:debug?shown.id:p.id,debug,destination:'use',ally:ally.card})}>Acquire &amp; remove <CardName id={ally.card}/></button>)}{cards[id].item&&!cards[id].removesAnyAlly&&!cards[id].removesAlly&&<button disabled={debug?shown.side!=='hunter'||shown.recovery!=='none':!canUseMarket(s,id,'acquire')} onClick={()=>act({type:'market',index,mode:'acquire',player:debug?shown.id:p.id,debug,destination:'use'})}>Acquire &amp; use immediately</button>}{cards[id].equipment&&<button disabled={(debug?shown:p).recovery!=='none'||(debug?shown.side!=='hunter':!canUseMarket(s,id,'acquire'))} onClick={()=>act({type:'market',index,mode:'acquire',player:debug?shown.id:p.id,debug,destination:'equipment'})}>Acquire &amp; equip</button>}{(!s.pendingFortune||debug)&&<button disabled={!debug&&!canUseMarket(s,id,'deny')} onClick={()=>act({type:'market',index,mode:'deny',player:debug?shown.id:p.id,debug})}>Trash</button>}{debug&&<button onClick={()=>act({type:'market',index,mode:'replace',player:shown.id,debug:true})}>Replace</button>}</>}</div>}</article>)}</div></section>
 {error&&<p role="alert" className="error">{error}</p>}<p className="status" role="status">{notice}</p>
 <CombatDesk s={s} act={act} viewer={canSeeHand||(shown.id==='dracula'&&(!side||side==='dracula')&&!combatChooser)?shown.id:''} debug={debug}/>
 </fieldset>
 <div className="layout"><section><fieldset className="play-area" disabled={waiting}><h2>Europe (Encounters: {s.locations.reduce((total,location)=>total+location.deck.length,0)})</h2><p className="muted">One connection takes you to a city directly above, below, left, or right on the map. Consecrated cities remain passable. Cultists can enter as an encounter.</p>{s.pendingGroupPassage&&<div><p>Group Passage: choose which Hunters to bring, then select a destination.</p>{groupPassagePartners(s).map(h=><label className="choice" key={h.id}><input type="checkbox" checked={passengers.includes(h.id)} onChange={e=>setPassengers(e.target.checked?[...passengers,h.id]:passengers.filter(id=>id!==h.id))}/>{h.name}</label>)}</div>}<div className="map">{cities.map((city,i)=><div className="city" key={city}><strong className="city-name">{city}{s.locations[i].closed&&<span className="consecrated-symbol" role="img" aria-label="Consecrated">✝</span>}</strong><FacilityControls key={p.id+":"+i+":"+s.round+":"+s.phase} s={s} city={i} enabled={viewerSide==='hunter'&&!waiting} act={act}/><div>{s.players.filter(p=>p.side==='hunter'&&p.city===i).map(p=><span className="token" key={p.id}>{playerLabel(s,p)}</span>)}</div>{visibleDracula===i&&<span className="token">{playerLabel(s,s.players[4])} (hidden)</span>}<small>{`${s.locations[i].closed?'Consecrated · ':''}${s.locations[i].deck.length} encounters remaining`}</small>{alliesAt(s,i).map(ally=><div className="map-ally" key={ally.card}><span><CardName id={ally.card}/></span><small>{cards[ally.card].description}{ally.card==='dm-renfield'&&` (${ally.reserve?.length??0} encounters remaining)`}</small></div>)}{debug&&<details><summary>Deck (top first)</summary><ol>{s.locations[i].deck.map((c,n)=><li key={n}>{encounterNames[c]}</li>)}</ol>{(Object.keys(encounterNames) as (keyof typeof encounterNames)[]).map(card=><button key={card} disabled={!s.locations[i].deck.includes(card)||!!s.winner} onClick={()=>act({type:'stack',city:i,card})}>Put {encounterNames[card]} on top</button>)}{alliesAt(s,i).map(ally=><button key={ally.card} disabled={!!s.winner||!!s.combat||!!s.pendingWraith} onClick={()=>act({type:'removeAlly',city:i,card:ally.card,debug:true})}>Remove <CardName id={ally.card}/> (−1 Darkness)</button>)}</details>}{s.pendingTravel>0&&<button disabled={!validDestination(p.city,i,s.pendingTravel)} onClick={()=>act({type:'travel',city:i,companions:s.pendingGroupPassage?passengers:undefined})}>Move to {city}</button>}</div>)}</div></fieldset></section>
 <section>
 <div className="player-desk-heading"><div><h2 className="player-name">{s.winner?'Game over':<><span>{p.name}</span><PlayerPortrait name={p.name}/></>}</h2><div className="turn-phase"><PhaseIndicator phase={s.phase}/><span className="eyebrow">{calendarLabel(s)} · {s.phase}</span></div></div><button disabled={waiting||!!s.winner||!!s.combat||!!s.pendingWraith||!!s.pendingAssessment||!!s.pendingQuincyDraw?.length||s.correspondence?.stage==='trade'||!!s.pendingInvestigation} onClick={()=>act({type:'advance'})}>{p.side==='hunter'&&!s.played&&p.recovery==='none'?'Pass turn →':'End turn →'}</button></div>
 {!s.winner&&p.side==='hunter'&&p.equipment.length>0&&<small className="turn-equipment">{p.equipment.map(id=><React.Fragment key={id}>{equipmentLabel(id)}</React.Fragment>)}</small>}<p>{s.winner?(s.winner==='hunters'?'Hunters win! Dracula was defeated.':'Dracula wins! Darkness has reached the target.'):s.pendingWraith?'Resolve Wraith’s Night ability below before continuing.':s.combat?'Resolve the showdown below before continuing.':p.recovery==='resting'?'Recovering: end this turn. Full HP returns at the start of your following turn.':s.pendingQuincyDraw?.length?'Quincy Morris: choose whether to draw a card below.':s.pendingInvestigation?'Resolve the investigation choice below.':s.pendingSearch?'Methodical Search: choose one examined encounter below.':s.pendingDispatch?s.pendingRally?'Rally the Hunters: move another Hunter one connection closer.':'Urgent Dispatch: choose another Hunter and destination below.':s.pendingVision?s.pendingVision.shadow?'Shadow Passage: privately view an encounter below.':s.pendingVision.wax?'Wax Cylinders: reveal a card at a Hunter’s city, then choose top or bottom below.':'Shared Vision: privately examine another city, then choose top or bottom below.':s.correspondence?.stage==='trade'?'Correspondence: choose a Hunter and exchange one hand card each.':s.correspondence?.stage==='play'?'Play the card you received, or end your turn to keep it.':s.pendingAssessment?'Clinical Assessment: choose one card to discard below.':s.assessmentDrawnFrom!==undefined?'Clinical Assessment: play one of the cards you drew, or end your turn.':s.pendingMedical?'Medical Expertise: choose a Hunter at your city to heal below.':s.pendingPsychic?'Hypnosis: Dracula must reveal a quadrant below.':s.pendingAlly?'Place the ally in any unoccupied city using the Dracula view.':s.pendingEncounter?`Place ${encounterNames[pendingEncounterCard(s)]} in the Dracula view.`:s.pendingSwap?'Resolve Dracula’s movement below.':s.pendingTravel?`Choose a destination within ${s.pendingTravel} connection(s) on the map.${s.pendingTravelEncounter?' At Night, Ready the Carriage adds a Brush with Darkness and shuffles the destination pile only if the city is open.':''}`:s.pendingInfluence?darkInfluenceText[cardPhase(s)] :s.pendingFortune?`Acquire ${s.pendingFortune} Hunter market card(s).`:s.pendingSupply?visitTheMarketText[s.phase]:s.nightPlay==='choose'?'Call of the Night: play one more card using its Night ability.':s.played?'Standard card played. End the turn when ready.':p.side==='hunter'?'Play a card, trade with a Hunter at your city, or pass.':'Play one eligible card. An empty eligible hand can pass.'}</p>
 {playerSelector}<p>Location: {shown.side==='hunter'?cities[shown.city]:visibleDracula!==null?cities[visibleDracula]:'Hidden'}</p>{playerHealth}<p>Equipment: {shown.equipment.length?'':'None'}</p>{shown.equipment.map((id,index)=><div key={`${id}-${index}`}><strong><CardName id={id}/></strong><small>{highlightAllyTarget(cards[id].description, cards[id].removesAlly)}</small>{canSeeHand&&shown.id===p.id&&removableEquipment(s).some(e=>e.index===index)&&alliesAt(s,shown.city).filter(ally=>cards[id].removesAnyAlly||ally.card===cards[id].removesAlly).map(ally=><button key={ally.card} disabled={waiting} onClick={()=>act({type:'sacrificeEquipment',index,ally:ally.card})}>Trash {cards[id].name} to remove <CardName id={ally.card}/> (use turn)</button>)}</div>)}{cardCounts}
 <fieldset className="play-area" disabled={waiting}>
 {canSeeHand&&shown.id===p.id&&p.side==='hunter'&&p.recovery==='none'&&!s.played&&!s.combat&&!s.winner&&p.hand.some(id=>!isBasicHunterCard(id))&&<details>
  <summary>Trash a card and pass</summary>
  <p>Choose one non-basic card to permanently trash from your hand and end your turn.</p>
  <div className="buttons">{p.hand.map((id,index)=>!isBasicHunterCard(id)&&<button key={index} onClick={()=>act({type:'advance',trashIndex:index})}>Trash {cards[id].name} and pass</button>)}</div>
 </details>}
 {canSeeHand?<div className="hand">{shown.hand.map((id,i)=><article className="card" key={`${id}-${i}`}><strong><CardName id={id}/></strong>{(cards[id].event||cards[id].item||cards[id].equipment)&&<small>{cards[id].event?'Event':cards[id].item?'Item':'Equipment'}</small>}<CardDescription card={cards[id]}/>{shown.id===p.id&&s.pendingVampireLore==='night-discard'?<button onClick={()=>act({type:'vampireLoreDiscard',index:i})}>Discard this card</button>:shown.id===p.id&&(id==='dm-unholy'||id==='dm-mesmerize'||id==='dm-pride'?<DraculaStandard s={s} index={i} id={id} act={act}/>:preparationCards.includes(id)&&preparationTrashes(id,cardPhase(s))?<div className="buttons">{shown.hand.map((target,j)=>i!==j&&<button key={j} disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i,trashIndex:j})}>Trash {cards[target].name}</button>)}</div>:cards[id].side==='dracula'&&combatCardAllowed(id)?<div className="buttons">
 <button disabled={!canPlayStandard(s,shown,id,i)||!canCycleDraculaCombat(s,shown,id)} onClick={()=>act({type:'play',index:i,choice:'cycle-combat'})}>Discard to draw 1 card</button>
 {cards[id].escape&&<button disabled={!canPlayStandard(s,shown,id,i)||!canUseEscapeMove(s,id)} onClick={()=>act({type:'play',index:i})}>Move one connection</button>}
 </div>:id==='signature-2-1'?<div className="buttons">
 <button disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i})}>{cardPhase(s)==='day'?"Reveal Dracula's hand":'Schedule the next Day discard'}</button>
 </div>:id==='dm-midnight-ritual'&&cardPhase(s)==='night'?<div className="buttons">{cities.map((city,j)=>isOpenLocation(s,j)&&<button key={city} disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i,city:j})}>Ritual in {city}</button>)}</div>:id==='combat'?<div className="buttons"><button disabled={!!s.winner||!!s.combat||!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i,choice:'heal'})}>Heal 1 HP</button>{shown.hand.map((target,j)=>j!==i&&<button key={j} disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i,choice:'trash',trashIndex:j})}>Trash {cards[target].name}</button>)}<small>Keep in hand for +{s.config.basicCombat} during combat.</small></div>:cards[id].healCompanion?<div className="buttons">{medicalTargets(s,shown.id).some(h=>h.id!==shown.id)?medicalTargets(s,shown.id).filter(h=>h.id!==shown.id).map(h=><button key={h.id} disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i,healTarget:h.id})}>Heal yourself and {h.name}</button>):<button disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i})}>Heal yourself</button>}</div>:cards[id].item&&(cards[id].removesAnyAlly||cards[id].removesAlly)?<div className="buttons">{itemAllyTargets(s,shown,id).map(ally=><button key={ally.card} disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i,ally:ally.card})}>Trash to remove <CardName id={ally.card}/></button>)}</div>:cards[id].equipment?<button disabled={!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i})}>Equip</button>:<button disabled={!!s.winner||!!s.combat||!canPlayStandard(s,shown,id,i)} onClick={()=>act({type:'play',index:i})}>Play card</button>)}</article>)}{!shown.hand.length&&<p>No cards in hand.</p>}</div>:<p className="scope">This hand is concealed from the current side. Select the active player to play.</p>}
 {canSeeHand&&<TradeDesk s={s} act={act} viewer={shown.id}/>}
 {s.correspondence?.stage==='trade'&&(canSeeHand&&shown.id===p.id||debug)&&<CorrespondenceDesk s={s} act={act}/>}
 </fieldset></section></div>
 <fieldset className="play-area" disabled={waiting}>
 <ResolutionPanel s={s} debug={debug}/>
 {s.pendingQuincyDraw?.length&&<section><h2>Quincy Morris</h2><p>{p.name}, choose whether to draw 1 card.</p><div className="buttons"><button onClick={()=>act({type:'quincyDraw',draw:true})}>Draw 1 card</button><button onClick={()=>act({type:'quincyDraw',draw:false})}>Skip drawing</button></div></section>}
 {s.pendingVampireLore==='day'&&<section><h2>Vampire Lore</h2><p>Dracula reveals his hand. Choose one card for him to discard.</p>{draculaView?<p>The Hunters are choosing one of the revealed cards.</p>:<div className="buttons">{s.players[4].hand.map((id,index)=><button key={`${id}-${index}`} onClick={()=>act({type:'vampireLoreDiscard',index})}>Discard <CardName id={id}/></button>)}</div>}</section>}
 {s.pendingVampireLore==='night-discard'&&<section><h2>Vampire Lore</h2>{draculaView?<><p>Dracula drew 3 cards for the new Day. Discard 1 card before taking the Day turn.</p><div className="buttons">{s.players[4].hand.map((id,index)=><button key={`${id}-${index}`} onClick={()=>act({type:'vampireLoreDiscard',index})}>Discard this card</button>)}</div></>:<p>Dracula must discard 1 card before taking the Day turn.</p>}</section>}
 {s.pendingInvestigation&&!s.combat&&<InvestigationDesk s={s} act={act} viewer={canSeeHand?shown.id:''} debug={debug}/>}
 {s.pendingSearch&&<section><h2>Methodical Search</h2>{canSeeHand&&(shown.id===s.pendingSearch||debug)?<><p>Choose one encounter to reveal and resolve. The other returns to the shuffled pile.</p><div className="buttons">{searchPeek(s,shown.id,debug).map((card,index)=><button key={index} onClick={()=>act({type:'methodicalSearch',index})}>Resolve {index+1}: {encounterNames[card]}</button>)}</div></>:<p>Select Jonathan’s player view to examine the cards privately.</p>}</section>}
 {s.pendingDispatch&&<section><h2>{s.pendingRally?"Rally the Hunters":"Urgent Dispatch"}</h2><p>{s.pendingRally?"Choose another Hunter and move them one connection closer to your city.":"Choose another Hunter and a destination connected to that Hunter’s location."}</p>{dispatchTargets(s).map(h=><div key={h.id}><h3>{h.name} · {cities[h.city]}</h3><div className="buttons">{dispatchDestinations(s,h).map(i=><button key={i} onClick={()=>act({type:'urgentDispatch',player:h.id,city:i})}>Move to {cities[i]}</button>)}</div></div>)}</section>}
 {s.pendingVision&&<section><h2>{s.pendingVision.shadow?"Shadow Passage":s.pendingVision.wax?"Wax Cylinders":"Shared Vision"}</h2>{canSeeHand&&(shown.id===s.pendingVision.player||debug)?<>{s.pendingVision.city===null?<><p>{s.pendingVision.shadow?"Choose any city with an encounter.":s.pendingVision.wax?"Choose a Hunter’s city with a nonempty encounter pile.":"Choose another city with a nonempty encounter pile."}</p><div className="buttons">{visionCities(s,s.pendingVision.player).map(i=><button key={i} onClick={()=>act({type:'visionCity',city:i})}>{cities[i]}</button>)}</div></>:<><p>{s.pendingVision.wax?"Revealed encounter":"Private vision"} · {cities[s.pendingVision.city]}: <strong>{encounterNames[visionPeek(s,shown.id,debug)??'encounter']}</strong></p><p>{s.pendingVision.shadow?"Leave the card on top or shuffle the pile.":"Return this card without resolving it."}</p><div className="buttons"><button onClick={()=>act({type:'visionReturn',position:'top'})}>Leave on top</button><button onClick={()=>act({type:'visionReturn',position:s.pendingVision?.shadow?'shuffle':'bottom'})}>{s.pendingVision.shadow?'Shuffle pile':'Put on bottom'}</button></div></>}</>:<p>Select the active player to finish examining the encounter.</p>}</section>}
 {s.pendingAssessment&&<section><h2>Clinical Assessment</h2>{canSeeHand&&(shown.id===p.id||debug)?<><p>Choose one card from your hand to discard.</p><div className="buttons">{p.hand.map((id,index)=><button key={index} onClick={()=>act({type:'assessmentDiscard',index})}>Discard {cards[id].name}</button>)}</div></>:<p>Select Dr. Seward in Player desk to choose his discard.</p>}</section>}
 {s.pendingMedical&&<section><h2>Medical Expertise</h2><p>Heal yourself or another conscious Hunter at your city for up to 2 HP. Exhausted Hunters must complete recovery.</p><div className="buttons">{medicalTargets(s,s.pendingMedical).map(h=><button key={h.id} onClick={()=>act({type:'medicalExpertise',player:h.id})}>{h.name} · Heal {Math.min(h.damage,cards['signature-3-0'].healing??2)}</button>)}</div></section>}
 {s.pendingPsychic==='quadrant'&&<section><h2>Hypnosis · reveal a quadrant</h2>{(side==='dracula'||(!side&&shown.id==='dracula'))?<><p>Choose one quadrant that contains your city. Only the selected quadrant will be announced.</p><div className="buttons">{hypnosisChoices(s).map(index=><button key={index} onClick={()=>act({type:'hypnosisReveal',quadrant:index})}>{hypnosisQuadrants[index].name}</button>)}</div></>:<p>{side?'Waiting for Dracula to name a quadrant.':'Select Dracula in Player desk to privately choose a quadrant.'}</p>}</section>}
 {s.pendingAlly&&<section><h2>Place location ally</h2>{draculaView?<><p><CardName id={s.pendingAlly}/> · {cards[s.pendingAlly].description}</p><p>Choose an open city. Wraith may share with another Ally; other Allies need a free slot.</p><div className="buttons">{cities.map((city,i)=><button key={city} disabled={!canPlaceAlly(s,s.pendingAlly!,i)} onClick={()=>act({type:'placeAlly',city:i})}>Place in {city}</button>)}</div></>:<p><CardName id={s.pendingAlly}/> is awaiting placement. Select Dracula in Player desk to place the ally.</p>}</section>}
 {s.pendingWraith&&<section className="debug"><h2>Wraith · Night ability</h2>{draculaView?<>{s.pendingWraith.stage==='move'?<><p>Move Wraith to an open connected location. It may share with another Ally. This does not use Dracula’s standard action.</p><div className="buttons">{wraithDestinations(s).map(city=><button key={city} onClick={()=>act({type:'wraithMove',city})}>Move Wraith to {cities[city]}</button>)}</div></>:<><p>Private bottom encounter · {cities[s.pendingWraith.city]}: <strong>{encounterNames[wraithPeek(s,shown.id,debug)??'encounter']}</strong></p><div className="buttons"><button onClick={()=>act({type:'wraithReturn',position:'top'})}>Move bottom encounter to top</button><button onClick={()=>act({type:'wraithReturn',position:'bottom'})}>Keep on bottom</button></div></>}</>:<p>Select Dracula to resolve his private Wraith ability.</p>}</section>}
 {s.pendingEncounter&&<section><h2>Place {encounterNames[pendingEncounterCard(s)]}</h2>{draculaView?<><p>{s.pendingCultists?'Choose any city, including a consecrated city.':cardPhase(s)==='night'?'Night effect: choose any open city.':'Day: choose Dracula’s city or a connected location.'} Hunters will learn the selected city after placement; its entire deck will shuffle.</p><div className="buttons">{cities.map((city,i)=>canPlaceEncounter(s,i)&&<button key={city} disabled={!!s.winner} onClick={()=>act({type:'placeEncounter',city:i})}>Place in {city}</button>)}</div></>:<p>Dracula is choosing a city. Select Dracula in Player desk to access the hidden placement controls.</p>}</section>}
 {s.pendingSwap&&<ShadowPassage key={s.escapeMove??hiddenSwapName(s)} s={s} act={act} privateView={draculaView}/>}
 </fieldset>
 {debug&&<section className="debug"><h2>Debug laboratory</h2><p>Dracula’s true location: <strong>{cities[draculaLocation(s)]}</strong>. Location deck lists above show top card first.</p><p>Changes below bypass normal actions and are recorded in the log. Target: <strong>{shown.name}</strong> (choose at Player desk).</p><div className="buttons"><button disabled={shown.side!=='hunter'||!!s.winner} onClick={()=>act({type:'investigate',player:shown.id,debug:true})}>Investigate selected Hunter’s city</button><button onClick={()=>act({type:'draw',player:shown.id})}>Force draw</button><button disabled={!!s.winner||!!s.combat||!!s.pendingWraith} onClick={()=>act({type:'advance',debug:true})}>Force next turn / phase</button><label>Relocate Hunter (setup only) <select disabled={shown.side==='dracula'} value={shown.city} onChange={e=>act({type:'city',player:shown.id,city:Number(e.target.value)})}>{cities.map((c,i)=><option value={i} key={c}>{c}</option>)}</select></label><select aria-label="Card to add" value={newCard} onChange={e=>setNewCard(e.target.value)}>{Object.values(cards).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button onClick={()=>act({type:'add',player:shown.id,card:newCard})}>Add to discard</button></div>
 <div className="layout">{s.players.map(player=><div key={player.id}><h3>{player.name}</h3>{(['hand','draw','discard'] as const).map(zone=><details key={zone}><summary>{zone} ({player[zone].length})</summary><ol>{player[zone].map((id,index)=><li key={`${id}-${index}`}>{cards[id].name} <button aria-label={`Remove ${cards[id].name} from ${player.name} ${zone}`} onClick={()=>act({type:'remove',player:player.id,zone,index})}>Remove</button></li>)}</ol></details>)}</div>)}</div><details><summary>Market reserves, discards and denied cards</summary>{(['draw','discard','denied'] as const).map(zone=><p key={zone}>{zone}: {s.market[zone].map(id=>cards[id].name).join(', ')||'Empty'}</p>)}</details></section>}
 {!online&&<section><h2>Save & setup</h2><div className="buttons"><button onClick={()=>{try{const data=localStorage.getItem(KEY);if(!data)throw Error('No local save found.');setS(parseSave(data));setError('');setNotice('Local save loaded.');}catch(e){setError((e as Error).message);}}}>Load local save</button><button onClick={exportSave}>Export JSON</button><label className="file">Import JSON <input type="file" accept="application/json,.json" onChange={async e=>{const f=e.target.files?.[0];if(f)try{commit(parseSave(await f.text()));}catch(err){setError(`Import failed: ${(err as Error).message}`);}e.target.value='';}}/></label></div><p className="muted">Every action autosaves in this browser. Export before resetting to keep a separate copy.</p><details><summary>New game / reset</summary><p>Choose exactly four Hunters. Each Hunter will choose their starting city, then Dracula chooses secretly after seeing their positions. Reset replaces the current local save.</p>{hunters.map((h,i)=><label className="choice" key={h}><input type="checkbox" checked={selection.includes(i)} onChange={e=>setSelection(e.target.checked?[...selection,i]:selection.filter(n=>n!==i))}/>{h}</label>)}<button disabled={selection.length!==4} onClick={()=>{if(window.confirm('Reset the game and replace the local save?')){commit(createSetup(selection));setView('h0');}}}>Start new game ({selection.length}/4)</button></details></section>}
 <section><h2>Action log</h2><ol className="log" reversed>{s.log.filter(entry=>debug||!entry.startsWith('Debug:')).reverse().map((entry,i,entries)=><li key={entries.length-i}><span>{String(entries.length-i).padStart(3,'0')}</span> {entry}</li>)}</ol></section><footer>Provisional balance: hand size {s.config.handSize} · Darkness target {s.config.darknessTarget}. Defeat Dracula at 0 HP to win. Vampire Maturation advances after every complete Day/Night cycle. Combat signatures use provisional flat bonuses; Allies have distinct powers; Hunters trash matching equipped counters to remove them using a Day or Night action. Empty cities become permanently consecrated. Other placeholder effects remain deferred.</footer></main>;
}
function highlightAllyTarget(text: string, target?: string) {
 const name = target && cards[target].name;
 if (!name) return text;
 const start = text.indexOf(name);
 if (start === -1) return text;
 return <>{text.slice(0, start)}<span className="ally-target">{name}</span>{text.slice(start + name.length)}</>;
}

function PrintLinks(){return <nav className="buttons" aria-label="Printable materials"><a href="/print-kit.pdf">Print kit</a><a href="/rules-reference.pdf">Rules sheet</a></nav>;}

function DraculaStandard({s,index,id,act}:{s:State;index:number;id:string;act:(a:Action)=>void}){
 const [encounter,setEncounter]=useState<'fog'|'encounter'>('fog');
 const allowed=canPlayStandard(s,active(s),id,index);
 if(id==='dm-unholy')return <button disabled={!allowed} onClick={()=>act({type:'play',index})}>Heal 1 HP</button>;
 if(!allowed)return null;
 if(id==='dm-mesmerize'){
  const targets=s.market.face.flatMap((card,marketIndex)=>cards[card].side==='dracula'?[{card,marketIndex}]:[]);
  return <div className="buttons">{targets.map(({card,marketIndex})=><button key={marketIndex} onClick={()=>act({type:'play',index,marketIndex})}>Acquire {cards[card].name}</button>)}{targets.length===0&&<button onClick={()=>act({type:'play',index})}>Play without acquisition</button>}</div>;
 }
 return <div className="buttons">
  <label>Encounter <select value={encounter} onChange={e=>setEncounter(e.target.value as 'fog'|'encounter')}><option value="fog">Fog</option><option value="encounter">Brush with Darkness</option></select></label>
  {prideDestinations(s).map(city=><button key={city} onClick={()=>act({type:'play',index,city,encounter})}>Place in {cities[city]}</button>)}
 </div>;
}

function FacilityControls({s,city,enabled,act}:{s:State;city:number;enabled:boolean;act:(a:Action)=>void}){
 const [open,setOpen]=useState(false),[cost,setCost]=useState(-1),[target,setTarget]=useState(-1);
 const [delivery,setDelivery]=useState('discard');
 const facility=facilities[city],p=active(s);
 if(!facility)return <small>No facility</small>;
 const reason=facilityUnavailable(s,city);
 const available=enabled&&!reason;
 const options=facility.target==='city'?cities.map((name,i)=>({name,i})).filter(o=>validDestination(city,o.i,1)):
  facility.target==='market'?s.market.face.map((id,i)=>({name:cards[id].name,i,id})).filter(o=>cards[o.id].side==='hunter'):
  facility.target==='hand'&&available?p.hand.map((id,i)=>({name:cards[id].name,i})).filter(o=>o.i!==cost):[];
 const selected=city===6?cards[s.market.face[target]]:undefined;
 return <div className={'facility'+(available?'':' unavailable')}>
  <strong><span aria-hidden="true">{facility.icon} </span>{facility.name}</strong>
  <small><span className="day-icon" aria-hidden="true">☀ </span>Day · {s.facilitiesUsed.includes(city)?'Used today':'Unused today'}</small>
  <small>{facility.description}</small>
  {reason&&<small>{reason}</small>}
  {available&&!open&&<button onClick={()=>setOpen(true)}>Use facility</button>}
  {available&&open&&<div className="facility-choices">
   <label>Discard<select value={cost} onChange={e=>{setCost(+e.target.value);if(facility.target==='hand')setTarget(-1);}}><option value={-1}>Choose a card</option>{p.hand.map((id,i)=><option key={i} value={i}>{cards[id].name}</option>)}</select></label>
   {facility.target!=='none'&&<label>{facility.target==='city'?'Destination':facility.target==='market'?'Market card':'Card to trash'}<select value={target} onChange={e=>{setTarget(+e.target.value);setDelivery('discard');}}><option value={-1}>Choose a target</option>{options.map(({name,i})=><option key={i} value={i}>{name}</option>)}</select></label>}
   {selected&&(selected.item||selected.equipment)&&<label>Acquisition<select value={delivery} onChange={e=>setDelivery(e.target.value)}><option value="discard">To discard pile</option>{selected.equipment&&(p.equipment.length?<><option value="equip-discard">Equip, discard old equipment</option></>:<option value="equip-discard">Equip now</option>)}{selected.item&&(selected.removesAnyAlly||selected.removesAlly?itemAllyTargets(s,p,selected.id).map(a=><option key={a.card} value={'use:'+a.card}>Use to remove {cards[a.card].name}</option>):<option value="use">Use now</option>)}</select></label>}
   <button disabled={cost<0||(facility.target!=='none'&&!options.some(o=>o.i===target))} onClick={()=>{act({type:'facility',discardIndex:cost,target:target>=0?target:undefined,destination:delivery.startsWith('equip')?'equipment':delivery.startsWith('use')?'use':'discard',ally:delivery.split(':')[1]});}}>Activate</button>
   <button onClick={()=>{setOpen(false);setCost(-1);setTarget(-1);setDelivery('discard');}}>Cancel</button>
  </div>}
 </div>;
}

function CardDescription({card}: {card: (typeof cards)[string]}) {
 const {description, removesAlly} = card;
 const inlineCombat=description.startsWith('Combat: ');
 const art=cardArt[card.id];
 const alternatives=description.replace(/^Choose:\s*/,'').replace(/\. (?:OR|Or) /g,' OR ').split(/\s+(?:OR|Or)\s+/);
 return <>
  {art&&<img className="card-art" src={art} alt="" loading="lazy" width={300} height={148}/>}
  {card.ally?<strong className="card-timing">Dark Ally</strong>:<div className="card-timing">
   {(!combatCardAllowed(card.id)||card.id==='combat'||card.id==='signature-2-1'||card.item||card.escape)&&!/^(?:Day|Night|Day or Night)[:.]/.test(description)&&card.timing.map(phase=><span key={phase} className={phase+'-icon'} aria-label={phase} title={phase}>{phase==='day'?'☀':'☾'}</span>)}
   {(!inlineCombat&&(combatCardAllowed(card.id)||card.trashStrength)||card.discardStrength)&&<span title={card.equipment?'Equipment combat ability':'Playable in combat'} aria-label={card.equipment?'Equipment combat ability':'Playable in combat'}>⚔</span>}
  </div>}
  {alternatives.map((alternative,i)=><React.Fragment key={alternative}>{i>0&&<div className="card-or">OR</div>}{alternative.split(/\n\n|(?<=[.!?])\s+(?=(?:Day|Night): )/).map(ability=>{
   if(ability.startsWith('Combat: '))return <p key={ability}><span aria-label="Combat">⚔:</span> {ability.slice(8)}</p>;
   const match=ability.match(/^(Day|Night|Day or Night)[:.] (.*)$/);
   return <p key={ability}>{match&&<span className="card-timing">{match[1].includes('Day')&&<span className="day-icon" aria-label="Day">☀</span>}{match[1].includes('Night')&&<span className="night-icon" aria-label="Night">☾</span>}{': '}</span>}{highlightAllyTarget(match?match[2]:ability,removesAlly)}</p>;
  })}</React.Fragment>)}
 </>;
}

function MarketIcon() {
 return <svg className="market-icon" viewBox="0 0 16 16" width="24" height="24" shapeRendering="crispEdges" aria-hidden="true">
  <path fill="#a47a57" d="M3 7h2v6H3zm8 0h2v6h-2zM2 12h12v3H2z"/>
  <path fill="#ebbf80" d="M4 2h8v2h2v2h1v3H1V6h1V4h2z"/>
  <path fill="#ba5e6d" d="M6 2h2v7H5V6h1zm4 0h2v2h1v2h1v3h-3V6h-1z"/>
  <path fill="#92d5a6" d="M6 10h2v2H6z"/>
  <path fill="#f3d675" d="M8 11h2v1H8zM2 12h12v1H2z"/>
 </svg>;
}

function ResolutionPanel({s,debug}:{s:State;debug:boolean}){const summary=resolutionView(s,debug);return <section className="resolution" aria-labelledby="resolution-heading" aria-live="polite" aria-atomic="true"><div className="resolution-header"><h2 id="resolution-heading">Latest resolution</h2><span className="resolution-badge">{summary.status}</span></div>{summary.entries.length?<ul>{summary.entries.map((entry,i)=><li key={i}>{entry}</li>)}</ul>:<p>No public action has resolved yet.</p>}{summary.next&&<p className="resolution-next"><strong>Next:</strong> {summary.next}</p>}</section>;}

function CombatDesk({s,act,viewer,debug}:{s:State;act:(a:Action)=>void;viewer:string;debug:boolean}){
 const [extra,setExtra]=useState<string[]>([]),[destination,setDestination]=useState(-1),[index,setIndex]=useState(0);
 const c=s.combat;
 useEffect(()=>{setExtra([]);setDestination(-1);setIndex(0);},[c?.stage,c?.city]);
 if(!c||s.winner)return null;
 const participants=combatParticipants(s),player=participants.find(p=>p.id===viewer);
 const targets=draculaCombatTargets(s);
 return <section className="debug"><h2>Showdown · {cities[c.city]}</h2>
 <p>Hunters: {c.hunters.map(id=>s.players.find(p=>p.id===id)!.name).join(', ')}. Base strength {s.config.hunterBase} each; Dracula {draculaBaseStrength(s)}. Dracula wins ties. Damage equals the Strength difference plus any applicable ally bonus.</p>{alliesAt(s,c.city).map(ally=><p key={ally.card}>Location ally: <CardName id={ally.card}/>. {cards[ally.card].description}</p>)}
 {c.stage==='cards'?<><p>Choose one combat card or no card in order: Godalming, Harker, Seward, Helsing, Mina, then Dracula. Only participating Hunters are included. The player desk follows the next chooser automatically.</p>
 <ul>{participants.map(p=>{
  const choice=c.choices[p.id];
  const ready=p.side==='hunter'?(choice===-1?'Ready - No Card':'Ready - Card Played'):'Ready';
  return <li key={p.id}>{p.name}: {choice===undefined?'Awaiting choice':ready}</li>;
 })}</ul>
 {nextCombatPlayer(s)&&<p>Next choice: <strong>{nextCombatPlayer(s)!.name}</strong></p>}{player&&nextCombatPlayer(s)?.id===player.id&&<label>{player.name} · combat card <select value={c.choices[player.id]??-2} onChange={e=>act({type:'combatCard',player:player.id,index:Number(e.target.value)})}><option value={-2} disabled>Choose…</option><option value={-1}>No card</option>{player.hand.map((id,i)=>combatCardAllowed(id)&&<option key={i} value={i}>{cards[id].name}{combatCardStrength(s,id)?` (+${combatCardStrength(s,id)})`:''}{cards[id].selfDamage?` / lose ${cards[id].selfDamage} HP immediately`:''}</option>)}</select></label>}
 {!nextCombatPlayer(s)&&<div><p>Dracula revealed {c.choices.dracula>=0?cards[s.players[4].hand[c.choices.dracula]].name:'no combat card'}.{c.cancelledDraculaCard?' All card effects cancelled.':''}</p></div>}
  {equipmentCombatUsers(s).map(h=>{
  const card=cards[h.equipment[0]],trash=card.trashStrength!==undefined;
  return <button key={h.id} onClick={()=>act({type:trash?'trashCombatEquipment':'discardPistol',player:h.id})}>{h.name}: {trash?'trash':'discard'} {card.name} for +{card.trashStrength??card.discardStrength} Strength</button>;
 })}
 {targets.length?(viewer==='dracula'||debug?<div className="buttons">{targets.map(target=>{
  const hunter=participants.find(p=>p.id===target.player)!;
  const equipment=target.equipmentIndex===undefined?undefined:hunter.equipment[target.equipmentIndex];
  return <button key={`${target.player}:${target.equipmentIndex}`} onClick={()=>act({type:'resolveCombat',target})}>{equipment?`Discard ${hunter.name}’s ${cards[equipment].name}`:`Mesmerize ${hunter.name}`}</button>;
 })}</div>:<p>Select Dracula in Player desk to choose the combat card’s target.</p>):<button disabled={participants.some(p=>c.choices[p.id]===undefined)} onClick={()=>act({type:'resolveCombat'})}>Resolve showdown</button>}</>:<p>Hunters {c.hunterStrength} · Dracula {c.draculaStrength} · Damage {c.damage}</p>}
 {c.stage==='damage'&&(viewer==='dracula'||debug)?<><p>Dracula: each Hunter takes {Math.floor(c.damage/c.hunters.length)} damage. Choose {c.damage%c.hunters.length} Hunter(s) to take one additional damage.</p>{c.hunters.map(id=><label className="choice" key={id}><input type="checkbox" checked={extra.includes(id)} onChange={e=>setExtra(e.target.checked?[...extra,id]:extra.filter(x=>x!==id))}/>{s.players.find(p=>p.id===id)!.name}</label>)}<button disabled={extra.length!==c.damage%c.hunters.length} onClick={()=>act({type:'allocateDamage',extra})}>Apply damage</button></>:c.stage==='damage'?<p>Select Dracula in Player desk to allocate damage.</p>:null}
 {c.stage==='escape'&&(viewer==='dracula'||debug)?<><p>{c.escape==='mist'?'Mist: choose an open connected city secretly. Add a Brush with Darkness to the city Dracula left and every other open connected city.':'Bats: move up to two connections and choose an encounter to swap with Dracula. The final city will be public.'}</p><label>Escape destination <select value={destination} onChange={e=>{setDestination(Number(e.target.value));setIndex(0);}}><option value={-1}>Choose…</option>{escapeDestinations(s).map(i=><option key={i} value={i}>{cities[i]}</option>)}</select></label>{destination>=0&&c.escape==='bats'&&<label>Secret swap card <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{s.locations[destination].deck.map((id,i)=><option key={i} value={i}>{i+1}: {id}</option>)}</select></label>}<button disabled={destination<0} onClick={()=>act({type:'escape',city:destination,index:c.escape==='bats'?index:undefined})}>Escape</button><button onClick={()=>act({type:'escape',city:null})}>Stay in this city</button></>:c.stage==='escape'?<p>Select Dracula in Player desk to choose his escape.</p>:null}
 </section>;
}

function ShadowPassage({s,act,privateView}:{s:State;act:(a:Action)=>void;privateView:boolean}){
 const origin=draculaLocation(s);
 const escape=!!s.escapeMove;
 const mustMove=escape||!!s.pendingBodyguards;
 const [moving,setMoving]=useState<boolean|null>(mustMove?true:null),[from,setFrom]=useState(mustMove?origin:-1),[to,setTo]=useState(-1),[fromIndex,setFromIndex]=useState(mustMove?s.locations[origin]?.deck.indexOf('dracula')??-1:-1),[toIndex,setToIndex]=useState(-1);
 const eligible=(city:number)=>s.locations[city]?.deck.map((card,index):{card:keyof typeof encounterNames;index:number}=>({card,index})).filter(c=>moving?true:c.card!=='dracula')??[];
 const destinationCities=s.locations.map((_,i)=>i).filter(i=>i!==from&&eligible(i).length>0&&canSwapBetween(s,from,i));
 const canMove=s.locations.some((l,i)=>l.deck.length>0&&canSwapBetween(s,origin,i));
 const canBluff=s.locations.some((_,i)=>eligible(i).length>0&&s.locations.some((_,j)=>canSwapBetween(s,i,j)&&eligible(j).length>0));
 function choose(move:boolean){setMoving(move);setFrom(move?origin:-1);setTo(-1);setFromIndex(move?s.locations[origin].deck.indexOf('dracula'):-1);setToIndex(-1);}
 return <section className="debug"><h2>{s.escapeMove==='mist'?'Escape as Mist':s.escapeMove==='bats'?'Escape as Bats':hiddenSwapName(s)}</h2>{privateView?<>{s.pendingBodyguards?<p>Choose an open connected location. The destination is public and Szgany Bodyguards goes into its encounter pile.</p>:escape?<p>The destination stays hidden.</p>:<><p>Private Dracula controls. The public log announces only the two cities, never whether Dracula moved.</p><p>Move Dracula?</p><div className="buttons"><button disabled={!canMove} onClick={()=>choose(true)}>Yes — move Dracula</button><button disabled={!canBluff} onClick={()=>choose(false)}>No — swap other cards</button></div></>}
 {moving!==null&&<><p>{moving?'Swap from Dracula’s actual city.':'Choose two cities and swap cards other than Dracula.'} {s.pendingWolfForm?'The cities can be up to two connections apart.':'The locations must be directly connected.'}</p><div className="layout"><div><label>First city <select disabled={moving} value={from} onChange={e=>{setFrom(Number(e.target.value));setFromIndex(-1);setTo(-1);setToIndex(-1);}}><option value={-1}>Choose…</option>{s.locations.map((_,i)=>(moving?i===origin:eligible(i).length>0&&s.locations.some((_,j)=>canSwapBetween(s,i,j)&&eligible(j).length>0))&&<option key={i} value={i}>{cities[i]}</option>)}</select></label>{moving?<p>Selected card: Dracula (locked)</p>:from>=0&&<label>First secret card <select value={fromIndex} onChange={e=>setFromIndex(Number(e.target.value))}><option value={-1}>Choose…</option>{eligible(from).map(c=><option key={c.index} value={c.index}>{c.index+1}: {encounterNames[c.card]}</option>)}</select></label>}</div><div><label>Second city <select disabled={from<0} value={to} onChange={e=>{setTo(Number(e.target.value));setToIndex(-1);}}><option value={-1}>Choose…</option>{destinationCities.map(i=><option key={i} value={i}>{cities[i]}</option>)}</select></label>{to>=0&&<label>Second secret card <select value={toIndex} onChange={e=>setToIndex(Number(e.target.value))}><option value={-1}>Choose…</option>{eligible(to).map(c=><option key={c.index} value={c.index}>{c.index+1}: {encounterNames[c.card]}</option>)}</select></label>}</div></div><button disabled={fromIndex<0||toIndex<0||!destinationCities.includes(to)} onClick={()=>act({type:'swap',moveDracula:moving,from,to,fromIndex,toIndex})}>Secretly swap &amp; shuffle</button></>}
 </>:<p>Select Dracula in Player desk to access private movement controls.</p>}</section>;
}

function InvestigationDesk({s,act,viewer,debug}:{s:State;act:(a:Action)=>void;viewer:string;debug:boolean}){
 const hunter=active(s),card=cards[s.pendingInvestigation!];
 const review=investigationReview(s,viewer,debug);
 const name=(id:typeof review[number])=>encounterNames[id];
 return <section>
  <h2>{card.name}</h2>
  {viewer!==hunter.id&&!debug?<p>Select {hunter.name} in Player desk to resolve the choice privately.</p>:card.investigation==='repeat'?<>
   <p>Another Hunter is in this city. Investigate again?</p>
   <div className="buttons">
    <button onClick={()=>act({type:'resolveInvestigation',repeat:true})}>Investigate again</button>
    <button onClick={()=>act({type:'resolveInvestigation',repeat:false})}>Stop investigating</button>
   </div>
  </>:card.investigation==='rumors'?<>
   <p>Review these cards from top to bottom, then shuffle the location deck.</p>
   <ol>{review.map((id,index)=><li key={index}>{name(id)}</li>)}</ol>
   <button onClick={()=>act({type:'resolveInvestigation'})}>Shuffle location deck</button>
  </>:<>
   <p>Investigate one card. The other goes to the {card.investigation==='bottom'?'bottom':'top'} of the deck.</p>
   <div className="buttons">{review.map((id,index)=><button key={index} onClick={()=>act({type:'resolveInvestigation',index})}>Investigate {index+1}: {name(id)}</button>)}</div>
  </>}
 </section>;
}

function CorrespondenceDesk({s,act}:{s:State;act:(a:Action)=>void}){
 const hunter=active(s);
 const [partnerId,setPartnerId]=useState('');
 const [offerIndex,setOfferIndex]=useState(-1);
 const [receiveIndex,setReceiveIndex]=useState(-1);
 const partners=correspondencePartners(s);
 const partner=partners.find(h=>h.id===partnerId);
 return <section>
  <h3>Correspondence</h3>
  <p>Exchange one hand card each. Character-specific starting cards cannot be exchanged. You may immediately play the card you receive if it is legal this phase.</p>
  <div className="buttons">
   <label>Hunter <select value={partnerId} onChange={e=>{setPartnerId(e.target.value);setReceiveIndex(-1);}}>
    <option value="">Choose…</option>
    {partners.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
   </select></label>
   <label>Your card <select value={offerIndex} onChange={e=>setOfferIndex(Number(e.target.value))}>
    <option value={-1}>Choose…</option>
    {hunter.hand.map((id,index)=>canTradeCard(id)&&<option key={index} value={index}>{cards[id].name}</option>)}
   </select></label>
   {partner&&<label>{partner.name}’s card <select value={receiveIndex} onChange={e=>setReceiveIndex(Number(e.target.value))}>
    <option value={-1}>Choose…</option>
    {partner.hand.map((id,index)=>canTradeCard(id)&&<option key={index} value={index}>{cards[id].name}</option>)}
   </select></label>}
   <button disabled={!partner||offerIndex<0||receiveIndex<0} onClick={()=>act({type:'correspondenceTrade',player:partnerId,offerIndex,receiveIndex})}>Exchange cards</button>
  </div>
 </section>;
}

function TradeDesk({s,act,viewer}:{s:State;act:(a:Action)=>void;viewer:string}){
 const [open,setOpen]=useState(false);
 const [cost,setCost]=useState(-1),[offer,setOffer]=useState(''),[partnerId,setPartnerId]=useState(''),[receive,setReceive]=useState(''),[myTo,setMyTo]=useState('discard'),[theirTo,setTheirTo]=useState('discard');
 const p=active(s),partners=tradePartners(s),partner=partners.find(h=>h.id===partnerId);
 useEffect(()=>{setOpen(false);setCost(-1);setOffer('');setPartnerId('');setReceive('');setMyTo('discard');setTheirTo('discard');},[p.id,s.phase,s.round,s.played,viewer]);
 if(s.winner||s.combat||s.played||!partners.length||viewer!==p.id)return null;
 const selected=(h:typeof p,key:string)=>{const [zone,index]=key.split(':');return (zone==='hand'||zone==='equipment')?h[zone][Number(index)]:undefined;};
 const offered=selected(p,offer),received=partner?selected(partner,receive):undefined;
 const options=(h:typeof p,exclude=-1)=>(['hand','equipment'] as const).flatMap(zone=>h[zone].map((id,i)=>!canTradeCard(id)||(zone==='hand'&&i===exclude)?null:<option key={`${zone}:${i}`} value={`${zone}:${i}`}>{cards[id].name} ({zone==='hand'?'hand':'equipped'})</option>));
 const receipt=(value:string)=>({destination:value==='equipment'?'equipment' as const:'discard' as const});
 const destination=(h:typeof p,outgoing:string,incoming:string|undefined,value:string,setValue:(v:string)=>void)=>{
 if(!incoming||!cards[incoming].equipment)return null;
 const remaining=h.equipment.filter((_,i)=>outgoing!==`equipment:${i}`);
 return <label>{h.name}: received equipment <select value={value} onChange={e=>setValue(e.target.value)}><option value="discard">Place in discard</option>{remaining.length<1?<option value="equipment">Equip immediately</option>:<option value="equipment">Equip and discard {cards[remaining[0]].name}</option>}</select></label>;
 };
 return <div className="trade-control">
 <button aria-expanded={open} aria-controls="hunter-trade-options" onClick={()=>setOpen(!open)}>Trade with Hunter</button>
 {open&&<section id="hunter-trade-options"><h3>Trade with another Hunter</h3><p>Discard one hand card as your action, then exchange a remaining hand card or equipped item with a Hunter at your city. Unique character cards cannot be exchanged. Both Hunters may offer equipped equipment. Received equipment can be equipped immediately or placed in discard.</p>
 <div className="buttons"><label>Discard as cost <select value={cost} onChange={e=>{setCost(Number(e.target.value));setOffer('');setTheirTo('discard');}}><option value={-1}>Choose…</option>{p.hand.map((id,i)=><option key={i} value={i} disabled={!p.equipment.some(canTradeCard)&&!p.hand.some((other,index)=>index!==i&&canTradeCard(other))}>{cards[id].name}</option>)}</select></label>
 <label>Your card or equipment <select disabled={cost<0} value={offer} onChange={e=>{setOffer(e.target.value);setMyTo('discard');setTheirTo('discard');}}><option value="">Choose…</option>{options(p,cost)}</select></label>
 <label>Trade partner <select value={partnerId} onChange={e=>{setPartnerId(e.target.value);setReceive('');setMyTo('discard');setTheirTo('discard');}}><option value="">Choose…</option>{partners.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}</select></label>
 {partner&&<label>{partner.name}’s card or equipment <select value={receive} onChange={e=>{setReceive(e.target.value);setMyTo('discard');setTheirTo('discard');}}><option value="">Choose…</option>{options(partner)}</select></label>}
 {destination(p,offer,received,myTo,setMyTo)}{partner&&destination(partner,receive,offered,theirTo,setTheirTo)}
 <button disabled={cost<0||!offered||offer===`hand:${cost}`||!partner||!received} onClick={()=>act({type:'trade',player:partnerId,discardIndex:cost,offerZone:offer.startsWith('equipment:')?'equipment':'hand',offerIndex:Number(offer.split(':')[1]),receiveZone:receive.startsWith('equipment:')?'equipment':'hand',receiveIndex:Number(receive.split(':')[1]),receiveTo:received&&cards[received].equipment?receipt(myTo):{destination:'hand'},partnerTo:offered&&cards[offered].equipment?receipt(theirTo):{destination:'hand'}})}>Discard &amp; trade</button></div></section>}
 </div>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><OnlinePlay renderSolo={open=><App key="solo" openOnline={open}/>} renderGame={online=><App key="online" online={online}/>}/></React.StrictMode>);
