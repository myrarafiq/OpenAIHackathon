import {mountLiveChromeDemo} from './LiveChromeDemo';
const host=document.createElement('div');document.body.append(host);
mountLiveChromeDemo(host.attachShadow({mode:'open'}));
