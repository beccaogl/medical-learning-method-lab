let freeResponse = "";
let roundReason = "";
let planTopic = "";
let planInterval = "tomorrow";
let dualWater = "";
let dualSalt = "";
let dualSlots = {};
let dualSelected = "";
let dualStatus = "Choose a word or symbol tile to begin.";
let dualWordTiles = [];
let dualSymbolTiles = [];
let concreteSlots = {};
let concreteSelected = "";
let concreteTileBanks = {};
let concreteStatus = "Choose a tile to begin building your example.";
let elaborationModelShown = false;
let spacedGapSelections = {};
let spacedGapChecked = false;
function safeText(s) {
  return String(s).replace(/[&<>"']/g, function(c) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function actionButton(text, action, disabled) {
  return "<button class='btn' data-action='" + action + "'" + (disabled ? " disabled" : "") + ">" + text + "</button>";
}
function shuffledTiles(tiles) {
  var result = tiles.slice();
  for (var i = result.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var temporary = result[i];
    result[i] = result[j];
    result[j] = temporary;
  }
  if (result.length > 1 && result.every(function(tile, index) { return tile.id === tiles[index].id; })) {
    result.push(result.shift());
  }
  return result;
}
function bindPractice() {
  root.querySelectorAll(".card [data-action]").forEach(function(b) {
    b.addEventListener("click", function() { act(b.dataset.action); });
  });
  root.querySelectorAll(".card [data-choice]").forEach(function(b) {
    b.addEventListener("click", function() { selected=+b.dataset.choice; activity(); });
  });
  var ids = {
    response: function(v) { freeResponse = v; },
    reason: function(v) { roundReason = v; },
    planTopic: function(v) { planTopic = v; },
    planInterval: function(v) { planInterval = v; },
    dualWater: function(v) { dualWater = v; },
    dualSalt: function(v) { dualSalt = v; }
  };
  Object.keys(ids).forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function(e) {
      ids[id](e.target.value);
      if (id === "planInterval") {
        var plannedInterval = root.querySelector("#plannedInterval");
        if (plannedInterval) plannedInterval.textContent = e.target.options[e.target.selectedIndex].textContent;
      }
      var submit = root.querySelector("[data-enable-on-input]");
      if (submit) submit.disabled = !practiceReady();
      var reveal = root.querySelector("[data-action='reveal']");
      if (reveal && id === "response") reveal.disabled = !freeResponse.trim();
      var makePlan = root.querySelector("[data-action='makePlan']");
      if (makePlan) makePlan.disabled = !planTopic.trim();
    });
  });
}
function practiceReady() {
  var ex = data.exercise || {};
  if (ex.type === "schedule") return !!planTopic.trim();
  if (ex.type === "dualcode") return !!dualWater && !!dualSalt;
  if (ex.type === "interleaving") return selected >= 0 && !!roundReason.trim();
  return !!freeResponse.trim();
}
function renderConcreteBuilder(ex) {
  var banks=concreteTileBanks;
  var allTiles=Object.keys(ex.tiles).reduce(function(all,key){return all.concat(banks[key]||ex.tiles[key]);},[]);
  var placed=Object.values(concreteSlots);
  function findTile(id){return allTiles.find(function(tile){return tile.id===id;});}
  function tileButton(tile,kind){
    if(placed.indexOf(tile.id)>=0)return "";
    var selectedClass=concreteSelected===tile.id?" selected":"";
    return "<button type='button' class='example-tile"+selectedClass+"' draggable='true' data-concrete-tile='"+tile.id+"' data-kind='"+kind+"' aria-pressed='"+(concreteSelected===tile.id)+"'>"+safeText(tile.label)+"</button>";
  }
  function slot(stage){
    var id=concreteSlots[stage.key]||"";
    var tile=id?findTile(id):null;
    var correct=!!(checked&&id&&id===ex.expected[stage.key]);
    var resultClass=checked&&id?(correct?" placement-correct":" placement-incorrect"):"";
    var result=checked&&id?"<span class='placement-result'>"+(correct?"✓ Fits the example":"Needs a change")+"</span>":"";
    var text=tile?safeText(tile.label):"<span class='slot-prompt'>Drop or click a "+safeText(stage.tileType)+" tile here</span>";
    var extra=id?" data-tile-id='"+id+"' draggable='true'":"";
    var status=checked&&id?(correct?"; correct placement":"; incorrect placement"):"";
    return "<button type='button' class='visual-slot"+resultClass+"' data-concrete-slot='"+stage.key+"' data-kind='"+stage.tileType+"' aria-label='"+safeText(stage.label)+ (tile?": "+tile.label:"; empty")+status+"'"+extra+">"+text+result+"</button>";
  }
  var complete=ex.stages.every(function(stage){return !!concreteSlots[stage.key];});
  var html="<div class='step-label'>Step 3 · Practice</div>";
  html+="<h2>"+ex.prompt+"</h2><p class='lede'>"+ex.instruction+"</p>";
  html+="<div class='concrete-rule'><strong>General idea</strong><p>"+ex.general_idea+"</p></div>";
  html+="<div class='example-tile-banks'>"+Object.keys(ex.tiles).map(function(kind){return "<section class='tile-bank'><h3>"+ex.tile_titles[kind]+"</h3><div class='tile-list'>"+(banks[kind]||ex.tiles[kind]).map(function(tile){return tileButton(tile,kind);}).join("")+"</div></section>";}).join("")+"</div>";
  html+="<div class='concrete-example-builder'><div class='builder-title'>Build a specific example</div><div class='concrete-example-stages'>"+ex.stages.map(function(stage){return "<section class='builder-stage'><div class='stage-heading'>"+stage.label+"</div>"+slot(stage)+"</section>";}).join("")+"</div></div>";
  html+="<p class='note' id='concreteStatus' role='status'>"+safeText(concreteStatus)+"</p>";
  if(checked){
    var matches=ex.stages.every(function(stage){return concreteSlots[stage.key]===ex.expected[stage.key];});
    html+="<div class='callout'><strong>"+(matches?"Your example shows the general idea.":"Not quite—some parts do not match the general idea yet.")+"</strong><p>"+(matches?"Each choice makes the abstract idea specific.":"Look for the red “Needs a change” labels; green labels show which parts fit.")+"</p><p><strong>Example to compare:</strong> "+ex.model+"</p></div>";
    html+="<section class='self-check' aria-label='Check your concrete example'><h3>Check your example</h3><ul><li>Did you name one specific whole or case?</li><li>Does a detail of the case show the key feature of the general idea?</li><li>Can you explain how this case illustrates the idea?</li></ul></section>";
    html+="<div class='actions'>"+actionButton("Check my example again","check",false)+" "+actionButton("Apply the skill","apply",false)+"</div>";
  }else{
    html+="<div class='actions'>"+actionButton("Check my example","check",!complete)+"</div>";
  }
  root.querySelector(".card").innerHTML=html;
  root.querySelectorAll(".card [data-action]").forEach(function(button){button.addEventListener("click",function(){act(button.dataset.action);});});
  root.querySelectorAll("[data-concrete-tile]").forEach(function(button){
    button.addEventListener("click",function(){
      checked=false;
      concreteSelected=concreteSelected===button.dataset.concreteTile?"":button.dataset.concreteTile;
      concreteStatus=concreteSelected?"Selected "+findTile(concreteSelected).label+". Choose a matching slot.":"Choose a tile to begin building your example.";
      renderConcreteBuilder(ex);
      var focus=concreteSelected?root.querySelector("[data-concrete-tile='"+concreteSelected+"']"):null;if(focus)focus.focus();
    });
    button.addEventListener("dragstart",function(event){event.dataTransfer.setData("text/plain",button.dataset.concreteTile);});
  });
  root.querySelectorAll("[data-concrete-slot]").forEach(function(slotButton){
    slotButton.addEventListener("click",function(){
      var key=slotButton.dataset.concreteSlot;
      if(concreteSelected){
        checked=false;
        placeConcreteTile(concreteSelected,key,slotButton.dataset.kind,ex);concreteSelected="";
        renderConcreteBuilder(ex);var focus=root.querySelector("[data-concrete-slot='"+key+"']");if(focus)focus.focus();
      }else if(slotButton.dataset.tileId){
        checked=false;
        concreteSelected=slotButton.dataset.tileId;concreteStatus="Selected "+findTile(concreteSelected).label+". Choose another matching slot to move it.";
        renderConcreteBuilder(ex);var focus=root.querySelector("[data-concrete-slot='"+key+"']");if(focus)focus.focus();
      }else{
        concreteStatus="Select a tile, then choose a matching slot.";
        var status=root.querySelector("#concreteStatus");if(status)status.textContent=concreteStatus;
      }
    });
    slotButton.addEventListener("dragover",function(event){event.preventDefault();slotButton.classList.add("drag-over");});
    slotButton.addEventListener("dragleave",function(){slotButton.classList.remove("drag-over");});
    slotButton.addEventListener("drop",function(event){
      event.preventDefault();slotButton.classList.remove("drag-over");var id=event.dataTransfer.getData("text/plain");
      if(id){checked=false;placeConcreteTile(id,slotButton.dataset.concreteSlot,slotButton.dataset.kind,ex);concreteSelected="";renderConcreteBuilder(ex);}
    });
    if(slotButton.dataset.tileId)slotButton.addEventListener("dragstart",function(event){event.dataTransfer.setData("text/plain",slotButton.dataset.tileId);});
  });
}
function placeConcreteTile(tileId,slotKey,slotType,ex){
  var tile=null;
  Object.keys(ex.tiles).some(function(kind){tile=ex.tiles[kind].find(function(item){return item.id===tileId;})||tile;return !!tile;});
  if(!tile)return;
  if(tile.type!==slotType){concreteStatus="Choose a "+slotType+" tile for this slot.";return;}
  Object.keys(concreteSlots).forEach(function(key){if(concreteSlots[key]===tileId)delete concreteSlots[key];});
  if(concreteSlots[slotKey])delete concreteSlots[slotKey];
  concreteSlots[slotKey]=tileId;
  concreteStatus="Tile placed. Continue building, then compare your example.";
}
function renderElaborationPractice(ex) {
  var html="<div class='step-label'>Step 3 · Practice</div>";
  html+="<h2>Practice elaboration</h2><p class='lede'>"+ex.instruction+"</p>";
  html+="<section class='why-example'><span class='visual-kicker'>ONE PRACTICE EXAMPLE</span><blockquote class='why-sentence'>“"+ex.sentence+"”</blockquote><div class='why-question'><span class='visual-kicker'>YOUR TURN</span><h3>"+ex.question+"</h3><p>Generate a plausible reason aloud or silently. Keep your idea in mind before comparing.</p></div></section>";
  if(!elaborationModelShown){
    html+="<div class='actions'>"+actionButton("I have a reason to compare","prepareElaborationReason",false)+"</div>";
  }
  if(elaborationModelShown){
    html+="<div class='callout' role='status'><strong>One possible answer to this example</strong><p>“"+ex.model_answer+"”</p><p><strong>Why it works:</strong> It gives a plausible reason for the action instead of simply repeating what happened. Other explanations may also fit.</p></div>";
    html+="<div class='tip-panel'><h3>Use the move with course material</h3><p>Ask why a new fact makes sense, connect it to what you know, and verify the explanation.</p></div>";
    html+="<section class='self-check' aria-label='Check your elaboration'><h3>Compare your explanation</h3><ul><li>Did your reason answer why he got into the car?</li><li>Did it add a meaningful idea instead of restating the sentence?</li><li>For course material, would you check that your explanation is accurate?</li></ul></section>";
    html+="<div class='actions'>"+actionButton("Apply the skill","apply",false)+"</div>";
  }
  root.querySelector(".card").innerHTML=html;
  bindPractice();
}
function renderSpacedMatch(ex) {
  var complete=ex.items.every(function(item){return !!spacedGapSelections[item.id];});
  var html="<div class='step-label'>Step 3 · Practice</div><h2>Match recall with the next gap</h2><p class='lede'>"+ex.instruction+"</p>";
  html+="<div class='gap-match-list'>"+ex.items.map(function(item){
    var selection=spacedGapSelections[item.id]||"";
    var correct=selection===ex.expected[item.id];
    var feedback=spacedGapChecked?"<span class='gap-match-result "+(correct?"good":"needs-work")+"'>"+(correct?"✓ Good fit":"Try a different gap")+"</span>":"";
    return "<div class='gap-match-row'><div class='gap-match-experience'><strong>"+item.title+"</strong><span>"+item.description+"</span></div><label><span class='field-label'>Next return</span><select class='response gap-match-select' data-gap-item='"+item.id+"' aria-label='Next return for "+safeText(item.title)+"'><option value=''>Choose a time gap</option>"+ex.intervals.map(function(interval){return "<option value='"+interval.value+"' "+(selection===interval.value?"selected":"")+">"+safeText(interval.label)+"</option>";}).join("")+"</select></label>"+feedback+"</div>";
  }).join("")+"</div>";
  html+="<p class='note'>These are flexible examples. Let recall guide your next gap; no single schedule fits every topic.</p>";
  if(spacedGapChecked){
    var allCorrect=ex.items.every(function(item){return spacedGapSelections[item.id]===ex.expected[item.id];});
    if(allCorrect)html+="<div class='callout' role='status'><strong>You matched the pattern.</strong><p>As a starting point, easy recall can support a longer gap. If recall was difficult, check and repair, then try again sooner. Adjust the interval to your retention goal and how the next recall goes.</p></div>";
    html+="<div class='actions'>"+actionButton("Check my matches again","checkSpacedMatches",false)+" "+actionButton("Apply the skill","apply",false)+"</div>";
  }else{
    html+="<div class='actions'><button class='btn' id='checkSpacedMatches' data-action='checkSpacedMatches'"+(complete?"":" disabled")+">Check my matches</button></div>";
  }
  root.querySelector(".card").innerHTML=html;
  bindPractice();
  root.querySelectorAll(".gap-match-select").forEach(function(select){
    select.addEventListener("change",function(){
      spacedGapSelections[select.dataset.gapItem]=select.value;
      if(spacedGapChecked){spacedGapChecked=false;activity();return;}
      var done=ex.items.every(function(item){return !!spacedGapSelections[item.id];});
      var check=root.querySelector("#checkSpacedMatches");if(check)check.disabled=!done;
    });
  });
}
function renderDualBuilder(ex) {
  var words=dualWordTiles.length?dualWordTiles:ex.words;
  var symbols=dualSymbolTiles.length?dualSymbolTiles:ex.symbols;
  var allTiles=words.concat(symbols);
  var placed=Object.values(dualSlots);
  function findTile(id){return allTiles.find(function(t){return t.id===id;});}
  function tileButton(tile,kind){
    if(placed.indexOf(tile.id)>=0)return "";
    var selectedClass=dualSelected===tile.id?" selected":"";
    var face=kind==="symbol"?"<span class='builder-glyph' aria-hidden='true'>"+safeText(tile.glyph)+"</span>":"";
    return "<button type='button' class='builder-tile"+selectedClass+"' draggable='true' data-tile='"+tile.id+"' data-kind='"+kind+"' aria-pressed='"+(dualSelected===tile.id)+"'>"+face+"<span>"+safeText(tile.label)+"</span></button>";
  }
  function slot(key,label,kind){
    var id=dualSlots[key]||"";
    var tile=id?findTile(id):null;
    var face=tile&&kind==="symbol"?"<span class='builder-glyph' aria-hidden='true'>"+safeText(tile.glyph)+"</span>":"";
    var inner=tile?face+"<span>"+safeText(tile.label)+"</span>":"<span class='slot-prompt'>Drop or click a "+kind+" tile here</span>";
    var extra=id?" data-tile='"+id+"' draggable='true'":"";
    var selectedClass=id&&dualSelected===id?" selected":"";
    var isCorrect=!!(checked&&id&&dualSlots[key]===ex.expected[key]);
    var resultClass=checked&&id?(isCorrect?" placement-correct":" placement-incorrect"):"";
    var resultText=checked&&id?"<span class='placement-result'>"+(isCorrect?"✓ Correct placement":"Needs a change")+"</span>":"";
    var resultLabel=checked&&id?(isCorrect?"; correct placement":"; incorrect placement"):"";
    return "<button type='button' class='visual-slot"+selectedClass+resultClass+"' data-slot='"+key+"' aria-label='"+label+(tile?": "+tile.label:"; empty")+resultLabel+"'"+extra+">"+inner+resultText+"</button>";
  }
  var html="<div class='step-label'>Step 3 · Practice</div>";
  html+="<h2>"+ex.prompt+"</h2><p class='lede'>"+ex.instruction+"</p>";
  html+="<div class='tile-banks'><section class='tile-bank'><h3>Word tiles</h3><div class='tile-list'>"+words.map(function(t){return tileButton(t,"word");}).join("")+"</div></section>";
  html+="<section class='tile-bank'><h3>Symbol tiles</h3><div class='tile-list'>"+symbols.map(function(t){return tileButton(t,"symbol");}).join("")+"</div></section></div>";
  html+="<div class='visual-builder'><div class='builder-title'>Your visual</div><div class='builder-stages'>";
  html+=ex.stages.map(function(stage,i){return "<section class='builder-stage'><div class='stage-heading'>"+stage+"</div>"+slot("word-"+i,"Stage "+(i+1)+" word","word")+slot("symbol-"+i,"Stage "+(i+1)+" symbol","symbol")+"</section>"+(i<ex.stages.length-1?"<div class='stage-arrow' aria-hidden='true'>→</div>":"");}).join("");
  html+="</div></div><p id='builderStatus' class='note' role='status'>"+safeText(dualStatus)+"</p>";
  var complete=Object.keys(ex.expected).every(function(key){return !!dualSlots[key];});
  if(checked){
    var matches=Object.keys(ex.expected).every(function(key){return dualSlots[key]===ex.expected[key];});
    html+="<div class='callout'><strong>Visual pairing check</strong><p><strong>"+(matches?"Correct: every word and symbol is paired in the right stage.":"Not correct yet: one or more tiles are in the wrong stage or pairing.")+"</strong></p><p>"+(matches?"Every tile is in the expected place.":"Look for the red “Needs a change” labels, then move those tiles. Green labels show correct placements.")+"</p><p><strong>Model visual:</strong> "+ex.model+"</p></div>";
    html+="<section class='self-check' aria-label='Check your visual'><h3>Check your visual</h3><p>Compare your arrangement with the model. Revise if needed.</p><ul><li>Does each symbol represent the same stage as its word label?</li><li>Does the sequence make sense from beginning to end?</li><li>Do the words and symbols communicate one connected idea?</li></ul></section>";
    html+="<div class='actions'>"+actionButton("Check my visual again","checkDual",false)+" "+actionButton("Apply the skill","apply",false)+"</div>";
  }else{
    html+="<div class='actions'><button class='btn' data-action='checkDual' data-builder-check disabled>Compare my visual</button></div>";
  }
  root.querySelector(".card").innerHTML=html;
  root.querySelectorAll(".card [data-action]").forEach(function(b){b.addEventListener("click",function(){act(b.dataset.action);});});
  root.querySelectorAll("[data-tile]:not([data-slot])").forEach(function(b){
    b.addEventListener("click",function(){
      dualSelected=dualSelected===b.dataset.tile?"":b.dataset.tile;
      dualStatus=dualSelected?"Selected "+findTile(dualSelected).label+". Now choose a slot.":"Choose a word or symbol tile to begin.";
      renderDualBuilder(ex);
      var focus=dualSelected?root.querySelector("[data-tile='"+dualSelected+"']"):null;if(focus)focus.focus();
    });
    b.addEventListener("dragstart",function(e){e.dataTransfer.setData("text/plain",b.dataset.tile);});
  });
  root.querySelectorAll("[data-slot]").forEach(function(slotEl){
    slotEl.addEventListener("click",function(){
      var key=slotEl.dataset.slot;
      if(dualSelected){
        placeDualTile(dualSelected,key,ex);dualSelected="";dualStatus="Tile placed. Continue building, then compare the visual.";
        renderDualBuilder(ex);var focus=root.querySelector("[data-slot='"+key+"']");if(focus)focus.focus();
      }else if(slotEl.dataset.tile){
        dualSelected=slotEl.dataset.tile;dualStatus="Selected "+findTile(dualSelected).label+". Choose another slot to move it.";
        renderDualBuilder(ex);var focus=root.querySelector("[data-slot='"+key+"']");if(focus)focus.focus();
      }else{
        dualStatus="Select a word or symbol tile, then choose an empty slot.";
        var status=root.querySelector("#builderStatus");if(status)status.textContent=dualStatus;
      }
    });
    slotEl.addEventListener("dragover",function(e){e.preventDefault();slotEl.classList.add("drag-over");});
    slotEl.addEventListener("dragleave",function(){slotEl.classList.remove("drag-over");});
    slotEl.addEventListener("drop",function(e){
      e.preventDefault();slotEl.classList.remove("drag-over");var id=e.dataTransfer.getData("text/plain");
      if(id){placeDualTile(id,slotEl.dataset.slot,ex);dualSelected="";dualStatus="Tile placed. Continue building, then compare the visual.";renderDualBuilder(ex);}
    });
    if(slotEl.dataset.tile)slotEl.addEventListener("dragstart",function(e){e.dataTransfer.setData("text/plain",slotEl.dataset.tile);});
  });
  var check=root.querySelector("[data-builder-check]");
  if(check)check.disabled=!complete;
}
function placeDualTile(tileId,slotKey,ex){
  var allowed=ex.words.concat(ex.symbols).some(function(t){return t.id===tileId;});
  if(!allowed)return;
  Object.keys(dualSlots).forEach(function(key){if(dualSlots[key]===tileId)delete dualSlots[key];});
  if(dualSlots[slotKey])delete dualSlots[slotKey];
  dualSlots[slotKey]=tileId;
}

function practiceActivity() {
  var ex = data.exercise || {type:"choice"};
  shell("");
  if (ex.type === "dual-builder") { renderDualBuilder(ex); return; }
  if (ex.type === "concrete-builder") { renderConcreteBuilder(ex); return; }
  if (ex.type === "elaboration-why") { renderElaborationPractice(ex); return; }
  if (ex.type === "spaced-match") { renderSpacedMatch(ex); return; }
  var html = "<div class='step-label'>Step 3 · Practice</div>";
  if (ex.type === "guided-choice") {
    html += "<h2>" + ex.prompt + "</h2><p class='lede'>" + ex.instruction + "</p><div class='choices' role='group' aria-label='Elaboration response choices'>";
    html += ex.choices.map(function(x,i){return "<button class='choice "+(selected===i?"selected":"")+"' data-choice='"+i+"' aria-pressed='"+(selected===i)+"'><strong>"+String.fromCharCode(65+i)+".</strong>"+x+"</button>";}).join("") + "</div>";
    if (checked) {
      var rightConnection = selected === ex.correct;
      html += "<div class='feedback "+(rightConnection?"good":"neutral")+"' role='status'><strong>"+(rightConnection?"Good connection.":"Try a more explanatory move.")+"</strong> "+ex.feedback[selected]+"</div>";
      html += "<div class='callout'><strong>Elaboration in action</strong><p>"+ex.takeaway+"</p></div>";
      html += "<div class='actions'>"+actionButton("Apply the skill","apply",false)+"</div>";
    } else {
      html += "<div class='actions'>" + actionButton("Check my choice","check",selected<0) + "</div>";
    }
  } else if (ex.type === "recall" || ex.type === "explain" || ex.type === "generate") {
    html += "<h2>" + ex.prompt + "</h2><p class='lede'>" + ex.instruction + "</p>";
    html += "<label class='field-label' for='response'>Your response</label>";
    html += "<textarea id='response' class='response' rows='5' placeholder='Write your answer in your own words...'>" + safeText(freeResponse) + "</textarea>";
    if (checked) {
      html += "<div class='callout'><strong>" + ex.model_title + "</strong><p>" + ex.model + "</p></div>";
      html += "<section class='self-check' aria-label='Self-check your response'><h3>Self-check your response</h3><p>Compare your answer with these points. Add or revise anything that is missing.</p><ul>" + ex.checkpoints.map(function(x){return "<li>"+x+"</li>";}).join("") + "</ul><p class='note'>Your response is for practice and is not scored.</p></section>";
      html += "<div class='actions'>" + actionButton("Continue to your plan","apply",false) + "</div>";
    } else {
      html += "<div class='actions'>" + actionButton("Show a model answer to compare","reveal",!freeResponse.trim()) + "</div>";
    }
  } else if (ex.type === "schedule") {
    html += "<h2>Build your next spaced retrieval visit.</h2><p class='lede'>" + ex.instruction + "</p><p>" + ex.prompt + "</p>";
    html += "<label class='field-label' for='planTopic'>What topic will you revisit?</label><input id='planTopic' class='response' type='text' value='" + safeText(planTopic) + "' placeholder='For example: β₂ receptor signaling'>";
    html += "<label class='field-label' for='planInterval'>When will you retrieve it?</label><select id='planInterval' class='response'>" + ex.intervals.map(function(x){return "<option value='"+safeText(x.value)+"' "+(planInterval===x.value?"selected":"")+">"+safeText(x.label)+"</option>";}).join("") + "</select>";
    html += "<p class='note'>If recall is very difficult, shorten the next gap; if it is easy, widen it.</p>";
    if (checked) {
      html += "<div class='callout'><strong>One return visit to add to your schedule</strong><p><strong>When:</strong> <span id='plannedInterval'>" + safeText(planInterval.charAt(0).toUpperCase()+planInterval.slice(1)) + "</span></p><p><strong>Study action:</strong> Retrieve " + safeText(planTopic) + " from memory, then check and correct any gaps.</p><p class='note'>This is one visit, not a complete schedule. Afterward, choose the next gap based on how recall went. Add this visit to your calendar or study notes if you want a reminder.</p></div><div class='actions'>" + actionButton("Apply the skill","apply",false) + "</div>";
    } else {
      html += "<div class='actions'>" + actionButton("Create my spaced plan","makePlan",!planTopic.trim()) + "</div>";
    }
  } else if (ex.type === "dualcode") {
    var opts = ex.options.map(function(x){return "<option value='"+safeText(x)+"'>"+safeText(x)+"</option>";}).join("");
    html += "<h2>" + ex.prompt + "</h2><p class='lede'>" + ex.instruction + "</p>";
    html += "<div class='dual-map' role='group' aria-label='Dual coding visual model'><div class='dual-representation'>";
    html += "<div class='dual-card'><strong>"+(ex.leftTitle||"Words")+"</strong><label for='dualWater'>"+(ex.leftPrompt||"What does this communicate?")+"</label><select id='dualWater' class='response'>" + opts + "</select></div>";
    html += "<div class='dual-link' aria-hidden='true'>↔</div>";
    html += "<div class='dual-card'><strong>"+(ex.rightTitle||"Relevant visual")+"</strong><label for='dualSalt'>"+(ex.rightPrompt||"What does this show?")+"</label><select id='dualSalt' class='response'>" + opts + "</select></div>";
    html += "</div><div class='dual-shared'>One connected idea</div></div>";
    html += "<p class='note'>The paired representations should clarify one idea.</p></div>";
    if (checked) {
      html += "<div class='callout'><strong>" + (dualWater===ex.correctWater && dualSalt===ex.correctSalt ? "Your labels match the model." : "Compare your labels with the model.") + "</strong><p>" + ex.model + "</p></div>";
      html += "<section class='self-check' aria-label='Check the visual'><h3>Check the visual</h3><p>Compare your visual and labels with these points. Revise if needed.</p><ul><li>Do the words communicate the idea clearly?</li><li>Does the visual represent the same idea?</li><li>Do the two representations work together?</li></ul></section>";
      html += "<div class='actions'>" + actionButton("Apply the skill","apply",false) + "</div>";
    } else {
      html += "<div class='actions'><button class='btn' data-action='checkDual' data-enable-on-input disabled>Compare my visual</button></div>";
    }
  } else {
    var round = data.rounds && data.rounds[qIndex];
    var prompt = round ? round.prompt : data.prompt;
    var choices = round ? round.choices : data.choices;
    var answer = round ? round.correct : data.correct;
    var feedback = round ? round.feedback : data.feedback;
    html += "<div class='tip-panel'><h3>Interleaving in action</h3><p>You are switching among related study strategies and choosing which one fits each example. Naming a clue helps you compare them.</p></div>";
    html += "<h2>" + prompt + "</h2><p class='lede'>Choose an answer, then name one clue that helped you decide.</p><div class='choices' role='group' aria-label='Answer choices'>";
    html += choices.map(function(x,i){return "<button class='choice "+(selected===i?"selected":"")+"' data-choice='"+i+"' aria-pressed='"+(selected===i)+"'><strong>"+String.fromCharCode(65+i)+".</strong>"+x+"</button>";}).join("") + "</div>";
    html += "<label class='field-label' for='reason'>What clue led you to that choice?</label><textarea id='reason' class='response' rows='2' placeholder='Name the distinguishing feature...'>" + safeText(roundReason) + "</textarea>";
    if (checked) {
      html += "<div class='feedback " + (selected===answer?"good":"neutral") + "' role='status'><strong>" + (selected===answer?"Good distinction.":"Use the feedback to adjust.") + "</strong> " + feedback + "</div>";
      html += "<section class='self-check' aria-label='Self-check your explanation'><h3>Self-check your explanation</h3><p>Before moving on, check your written clue:</p><ul><li>Did I name a specific feature of the case?</li><li>Did I explain how that feature helped me choose?</li></ul><p class='note'>You can revise your explanation above before continuing.</p></section>";
      html += "<div class='actions'>" + actionButton(data.rounds && qIndex < data.rounds.length-1 ? "Next mixed case" : "Apply the skill","nextRound",false) + "</div>";
    } else {
      html += "<div class='actions'><button class='btn' data-action='check' data-enable-on-input disabled>Check my distinction</button></div>";
    }
  }
  root.querySelector(".card").innerHTML = html;
  bindPractice();
}
activity = practiceActivity;

reflect = function() {
  shell("");
  var html = "<div class='step-label'>Step 4 · Apply</div>";
  html += "<h2>" + data.transfer_prompt + "</h2><p class='lede'>Choose the study move that best fits "+safeText(data.method)+".</p>";
  html += "<div class='choices' role='group' aria-label='Study strategy choices'>";
  html += data.transfer.map(function(x,i){return "<button class='choice "+(transfer===i?"selected":"")+"' data-choice='"+i+"' aria-pressed='"+(transfer===i)+"'><strong>"+String.fromCharCode(65+i)+".</strong>"+x+"</button>";}).join("");
  html += "</div>";
  if (transfer >= 0) {
    if (transfer === data.transfer_correct) {
      html += "<div class='feedback good'><strong>Study move:</strong> "+data.transfer_feedback+"</div>";
      html += "<div class='tip-panel'><h3>Tips for using it in your studying</h3><ul>"+data.integration_tips.map(function(x){return "<li>"+x+"</li>";}).join("")+"</ul></div>";
    } else {
      html += "<div class='feedback neutral'><strong>Try another study move.</strong> Choose the option that uses "+safeText(data.method)+" directly in your studying.</div>";
    }
  }
  html += "<details class='optional'><summary>Go deeper · explanation and sources</summary><div class='optional-body'><p>"+data.deep+"</p><strong>Sources and further reading</strong><ul>"+data.refs.map(function(r){return "<li><a href='"+r[1]+"' target='_blank' rel='noopener'>"+r[0]+"</a></li>";}).join("")+"</ul></div></details>";
  html += "<div class='actions'>"+actionButton("Finish this micro-lab","finish",transfer<0)+"</div>";
  root.querySelector(".card").innerHTML=html;
  root.querySelectorAll(".card [data-action]").forEach(function(b){b.addEventListener("click",function(){act(b.dataset.action);});});
  root.querySelectorAll(".card [data-choice]").forEach(function(b){b.addEventListener("click",function(){transfer=+b.dataset.choice;render();});});
};

var previousAct = act;
act = function(a) {
  var ex = data.exercise || {};
  if (a === "previous") { step = Math.max(0, step - 1); render(); return; }
  if (a === "check") {
    roundReason = document.getElementById("reason") ? document.getElementById("reason").value : roundReason;
    checked = true;
    activity();
    return;
  }
  if (a === "reveal") {
    freeResponse = document.getElementById("response").value;
    checked = true;
    activity();
    return;
  }
  if (a === "makePlan") {
    planTopic = document.getElementById("planTopic").value;
    planInterval = document.getElementById("planInterval").value;
    checked = true;
    activity();
    return;
  }
  if (a === "checkDual") {
    checked = true;
    activity();
    return;
  }
  if (a === "prepareElaborationReason") {
    elaborationModelShown = true;
    activity();
    return;
  }
  if (a === "checkSpacedMatches") {
    spacedGapChecked = true;
    activity();
    return;
  }
  if (a === "apply") {
    step = 3;
    render();
    return;
  }
  if (a === "nextRound") {
    if (data.rounds && qIndex < data.rounds.length-1) {
      roundReason = document.getElementById("reason").value;
      qIndex += 1;
      selected = -1;
      checked = false;
      roundReason = "";
      activity();
    } else {
      step = 3;
      render();
    }
    return;
  }
  if (a === "restart") {
    previousAct(a);
    return;
  }
  if (a === "activity") {
    step = 2;
    selected = -1;
    checked = false;
    qIndex = 0;
    freeResponse = "";
    roundReason = "";
    planTopic = ex.defaultTopic || "";
    planInterval = ex.intervals && ex.intervals[0] ? ex.intervals[0].value : "tomorrow";
    dualWater = "";
    dualSalt = "";
    dualSlots = {};
    concreteSlots = {};
    concreteSelected = "";
    concreteTileBanks = {};
    concreteStatus = "Choose a tile to begin building your example.";
    elaborationModelShown = false;
    spacedGapSelections = {};
    spacedGapChecked = false;
    if (ex.type === "concrete-builder") Object.keys(ex.tiles).forEach(function(kind){concreteTileBanks[kind]=shuffledTiles(ex.tiles[kind]);});
    dualSelected = "";
    dualWordTiles = ex.type === "dual-builder" ? shuffledTiles(ex.words) : [];
    dualSymbolTiles = ex.type === "dual-builder" ? shuffledTiles(ex.symbols) : [];
    dualStatus = "Choose a word or symbol tile to begin.";
    render();
    return;
  }
  previousAct(a);
};
