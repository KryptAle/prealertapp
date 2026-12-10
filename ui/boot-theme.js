try{
    var t = localStorage.getItem('prealertapp.theme') || 'dark';
    document.documentElement.setAttribute('data-theme', t);
  }catch(e){}
