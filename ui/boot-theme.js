try{
    var t = localStorage.getItem('prealertas.theme') || 'dark';
    document.documentElement.setAttribute('data-theme', t);
  }catch(e){}
