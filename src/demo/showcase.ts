import {mountLiveChromeDemo} from './LiveChromeDemo';
const host=document.createElement('div');document.body.append(host);
mountLiveChromeDemo(host.attachShadow({mode:'open'}));
// Local browser fixture: mirrors only the structural user-turn signal, no content.
document.querySelector('#submission-fixture')?.addEventListener('submit',event=>{
  event.preventDefault();
  const turn=document.createElement('div');turn.dataset.messageAuthorRole='user';
  document.querySelector('#fixture-turns')?.append(turn);
});
