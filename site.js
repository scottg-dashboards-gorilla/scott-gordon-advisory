/* C-Level Advising · small site script (no dependencies) */
(function(){
  'use strict';
  var doc=document;
  doc.documentElement.classList.add('js');
  var reduceMotion=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* menu (phones and small laptops) */
  var head=doc.querySelector('.site-head');
  var btn=doc.querySelector('.menu-btn');
  if(head&&btn){
    var setOpen=function(open){
      head.classList.toggle('is-open',open);
      btn.setAttribute('aria-expanded',open?'true':'false');
      var t=btn.querySelector('.t'); if(t)t.textContent=open?'Close':'Menu';
    };
    btn.addEventListener('click',function(){
      var open=!head.classList.contains('is-open');
      setOpen(open);
      /* the nav sits before the button in the page, so move focus into it or Tab skips it */
      if(open){var first=head.querySelector('.nav a');if(first)first.focus();}
    });
    doc.addEventListener('keydown',function(e){if(e.key==='Escape'&&head.classList.contains('is-open')){setOpen(false);btn.focus();}});
    head.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.nav a'))setOpen(false);});
  }

  /* the course down the margin: each section's fix lights as it arrives */
  var legs=[].slice.call(doc.querySelectorAll('.leg'));
  if(legs.length){
    if(reduceMotion) legs.forEach(function(l){l.classList.add('is-lit');});
    else if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(entries){
        entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('is-lit');io.unobserve(en.target);}});
      },{rootMargin:'0px 0px -35% 0px'});
      legs.forEach(function(l){io.observe(l);});
    } else legs.forEach(function(l){l.classList.add('is-lit');});
  }

  /* an article's contents list starts open where it has its own column */
  var toc=doc.querySelector('.art-side details');
  if(toc&&window.matchMedia&&window.matchMedia('(min-width:1041px)').matches)toc.open=true;

  /* year */
  [].slice.call(doc.querySelectorAll('[data-year]')).forEach(function(y){y.textContent=String(new Date().getFullYear());});

  /* analytics: calls, email and LinkedIn clicks */
  var track=function(name,params){try{if(typeof window.gtag==='function')window.gtag('event',name,params||{});}catch(e){}};
  window.claTrack=track;
  doc.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]'); if(!a)return;
    var href=a.getAttribute('href')||'';
    var where=a.getAttribute('data-where')||(a.closest('header')?'header':a.closest('footer')?'footer':'page');
    if(href.indexOf('mailto:')===0) track('email_click',{link_location:where,page_path:location.pathname});
    else if(/(^|\/)contact\.html/.test(href)) track('book_call_click',{link_location:where,page_path:location.pathname});
    else if(href.indexOf('linkedin.com')>-1) track('linkedin_click',{link_location:where,page_path:location.pathname});
  });

  /* copy an address to the clipboard */
  [].slice.call(doc.querySelectorAll('[data-copy]')).forEach(function(b){
    b.addEventListener('click',function(){
      var v=b.getAttribute('data-copy'),msg=doc.querySelector('[data-copy-msg]');
      var done=function(ok){if(!msg)return;msg.textContent=ok?'Copied. Paste it into your email app.':'Copy didn\u2019t work here. Select the address above instead.';msg.classList.toggle('is-err',!ok);};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(function(){done(true);track('email_copy',{page_path:location.pathname});},function(){done(false);});
      else done(false);
    });
  });

  /* home: AI virtual employee demo */
  var mfd=doc.querySelector('[data-mfd]');
  if(mfd){
    var TASKS={
      invoices:{title:'Accounts receivable',steps:[
        'Connect: QuickBooks, Stripe, bank feed',
        'Pull open invoices: 142 found',
        'Match payments to invoices: 128 matched',
        'Flag exceptions: 9 partial, 5 unmatched',
        'Re-check unmatched against remittances',
        'Reconciliation complete'],
        out:{head:'128 of 142 invoices cleared',lines:['14 exceptions queued for a person to review','Ledger matches the bank feed'],cmp:'Done by hand: about 5.5 hours, every week'}},
      followups:{title:'Collections',steps:[
        'Scan the aging report: 31 past due',
        'Sort by relationship and risk',
        'Draft a follow-up for each: 31 drafts',
        'Tone: firm, polite, on brand',
        'Route 4 sensitive accounts to you',
        'Drafts ready'],
        out:{head:'31 follow-ups drafted',lines:['27 ready to send, 4 waiting for you','Each one written to that account’s history'],cmp:'Done by hand: about 4 hours, every day'}},
      risk:{title:'Account health',steps:[
        'Read usage, tickets, invoices and sentiment',
        'Score 214 accounts',
        'Cross-check against churn signals',
        'Rank by revenue at risk',
        'Write the watchlist with reasons',
        'Watchlist ready'],
        out:{head:'7 at-risk accounts surfaced',lines:['Each with the reason and a next step','Ready before the renewal conversations'],cmp:'Done by hand: someone watching every account, all the time'}},
      brief:{title:'Daily operations brief',steps:[
        'Gather KPIs from 6 systems',
        'Reconcile overnight changes',
        'Detect anomalies: 2 found',
        'Summarize what changed and why',
        'Format one page for leadership',
        'Brief delivered'],
        out:{head:'Your ops brief, before standup',lines:['One page: what moved, what to watch','2 anomalies called out: margin and utilization'],cmp:'Done by hand: about 1.5 hours, every morning'}}
    };
    var log=mfd.querySelector('[data-log]'),out=mfd.querySelector('[data-out]'),title=mfd.querySelector('[data-title]'),clock=mfd.querySelector('[data-clock]');
    var btns=[].slice.call(mfd.querySelectorAll('[data-task]'));
    var screenEl=log.parentNode,reduce=reduceMotion;
    var pad=function(n){return String(n).padStart(2,'0');};
    var stamp=function(){var d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());};
    if(clock){clock.textContent=stamp();setInterval(function(){clock.textContent=stamp();},1000);}
    var run=0,timer=null;
    var line=function(text,cls){
      var row=doc.createElement('div');
      var t=doc.createElement('span');t.className='t';t.textContent=stamp();
      var x=doc.createElement('span');if(cls)x.className=cls;x.textContent=text;
      row.appendChild(t);row.appendChild(x);log.appendChild(row);log.scrollTop=log.scrollHeight;
      return x;
    };
    var finish=function(o,auto){
      out.innerHTML='';
      var h=doc.createElement('h3');h.textContent=o.head;out.appendChild(h);
      var ul=doc.createElement('ul');o.lines.forEach(function(l){var li=doc.createElement('li');li.textContent=l;ul.appendChild(li);});out.appendChild(ul);
      var p=doc.createElement('p');p.textContent=o.cmp;out.appendChild(p);
      out.classList.add('is-on');
      /* the result can land below the fold: show it, unless the visitor asked for nothing or has moved on */
      if(!auto&&screenEl.getBoundingClientRect().top<window.innerHeight&&out.getBoundingClientRect().bottom>window.innerHeight)out.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
    };
    var start=function(key,auto){
      var t=TASKS[key];if(!t)return;var me=++run;clearTimeout(timer);
      log.setAttribute('aria-live',auto?'off':'polite');out.setAttribute('aria-live',auto?'off':'polite');
      btns.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-task')===key?'true':'false');});
      title.textContent=t.title;out.classList.remove('is-on');log.innerHTML='';
      if(!auto)track('demo_task',{task:key});
      if(reduce){t.steps.forEach(function(s,i){line(s,i===t.steps.length-1?'ok':'');});finish(t.out,auto);return;}
      var i=0,prev=line('Dispatching the virtual employee','now');
      var next=function(){
        if(me!==run)return;
        if(prev)prev.className='';
        if(i<t.steps.length){prev=line(t.steps[i],i===t.steps.length-1?'ok':'now');i++;timer=setTimeout(next,520);}
        else finish(t.out,auto);
      };
      timer=setTimeout(next,380);
    };
    btns.forEach(function(b){b.addEventListener('click',function(){
      start(b.getAttribute('data-task'));
      /* on a phone the screen sits below the buttons: bring it into view */
      if(screenEl.getBoundingClientRect().top>window.innerHeight*.6)screenEl.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});
    });});
    /* run the first task once on its own when the panel comes into view, so it never sits blank */
    if(btns.length){
      var first=btns[0].getAttribute('data-task');
      if('IntersectionObserver' in window){
        var dio=new IntersectionObserver(function(en){if(en[0].isIntersecting){dio.disconnect();if(run===0)start(first,true);}},{threshold:.35});
        dio.observe(screenEl);
      } else start(first,true);
    }
  }
})();
