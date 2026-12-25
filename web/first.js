// Runs before anything is drawn: the time of day somebody has chosen. (Its hash is in the Content-Security-Policy.)
try{var t=localStorage.time;if(t=="day"||t=="night")document.documentElement.dataset.time=t}catch(e){}
document.documentElement.classList.add("js")
