// Chaser art fits the native guard skeleton and the four-legged chase rig.
// Each function builds geometry in local joint space, looking toward +Z.
window.rwmChasers = function(T,{add,box,disc,plate,ring}){
  const navy=0x112454,black=0x161429,blue=0x235dda,sky=0x4c99ff,brass=0xffb720;
  const skin=0xf09758,blush=0xe76c45,hair=0x281424,white=0xfff6de;
  const tan=0xc46925,honey=0xf5a34c,bib=0xffcf8d,fur=0x3d2230,rose=0xfe4772;
  const pi=Math.PI;
  function oval(c,x,y,z,w,h,d,rz=0,rx=0,detail=12){
    const shape=new T.SphereGeometry(.5,detail,Math.max(5,detail*.625|0));
    shape.scale(w,h,d);
    add(shape,c,x,y,z,5,rx,0,rz);
  }
  function limb(c,y,r,length,z=0){
    add(new T.CapsuleGeometry(r,length,4,12),c,0,y,z,5);
  }
  function eye(x,y,z,r){
    oval(white,x,y,z,r*2.15,r*2.38,r*1.32);
    oval(0x713815,x*.913,y,z+r*.485,r*1.49,r*1.8,r*.61);
    oval(0x100f22,x*.899,y,z+r*.675,r*1.057,r*1.38,r*.47);
    oval(0xffffff,x*.91-r*.257,y+r*.345,z+r*.902,r*.491,r*.491,r*.25);
  }
  function crest(x,y,z,r,side=0){
    const outline=[[-.54,.33],[0,.52],[.54,.33],[.47,-.17],[0,-.58],[-.47,-.17]];
    plate(brass,x,y,z,outline.map(([a,b])=>[a*r,b*r]),.012,2,side,.004);
    const dir=side?-1:1;
    plate(navy,x,y,z+.016*dir,outline.map(([a,b])=>[a*r*.77,b*r*.77]),.006,0,side);
    plate(brass,x,y,z+.024*dir,Array.from({length:10},(_,i)=>{
      const rad=r*(i%2?.137:.303);
      return [Math.sin(i*pi/5)*rad,Math.cos(i*pi/5)*rad];
    }),.006,2,side);
  }
  return {
    guardhead(){
      oval(hair,0,.249,-.061,.599,.537,.51,0,0,18);
      oval(skin,0,.22,.029,.59,.549,.55,0,0,20);
      oval(skin,0,.091,.074,.643,.352,.573,0,0,20);
      for(const s of [-1,1]){
        oval(skin,s*.302,.206,0,.132,.17,.106);
        oval(blush,s*.325,.205,.041,.063,.102,.026);
        oval(hair,s*.253,.294,.084,.086,.204,.182,s*-.2);
        eye(s*.108,.233,.284,.062);
        oval(hair,s*.109,.309,.299,.186,.058,.074,s*.235);
        oval(fur,s*.198,.094,.266,.125,.14,.128);
        oval(hair,s*.108,.121,.344,.27,.102,.11,-s*.28);
      }
      oval(hair,0,.066,.337,.164,.066,.063);
      oval(blush,0,.183,.354,.172,.135,.165);
      oval(skin,0,.203,.376,.14,.095,.125);
      // Peaked service cap with a gold cord and a matching back strap.
      disc(navy,0,.403,0,.322,.12,0,0,0,24,.31);
      disc(brass,0,.381,0,.323,.023,2,0,0,24);
      oval(blue,0,.506,.018,.758,.248,.711,0,-.09,22);
      oval(black,0,.359,.249,.641,.067,.383,0,.092,20);
      for(const s of [-1,1])oval(brass,s*.316,.401,.061,.055,.058,.057);
      crest(0,.484,.357,.159);
      box(black,0,.399,-.307,.275,.072,.05,.022);
      box(brass,0,.399,-.334,.084,.064,.016,.007,2);
    },
    guardtorso(){
      oval(blue,0,.291,.028,.843,.815,.714,0,0,20);
      oval(blue,0,.459,0,.916,.448,.611,0,0,18);
      disc(skin,0,.652,0,.161,.177,0,0);
      for(const s of [-1,1]){
        box(navy,s*.321,.628,0,.195,.072,.265,.033,0,-s*.19);
        oval(brass,s*.303,.668,.051,.054,.036,.054);
        box(0x17489e,s*.203,.329,.332,.152,.152,.061,.025);
        box(sky,s*.203,.386,.365,.165,.049,.014,.006);
        box(sky,s*.094,.561,.254,.155,.126,.055,.021,0,s*.48);
      }
      plate(navy,0,.355,.381,[[-.039,.147],[.039,.147],[.068,-.092],[0,-.16],[-.068,-.092]],.017);
      box(0x182e68,0,.52,.36,.112,.091,.082,.022);
      crest(-.204,.369,.371,.092);
      // Visible from the runner camera, even as the character recedes.
      box(navy,0,.372,-.302,.43,.247,.062,.027);
      for(const y of [.288,.449])box(sky,0,y,-.337,.396,.025,.017,.007);
      crest(0,.374,-.342,.142,pi);
      box(black,.305,.276,-.239,.153,.235,.107,.024,0,-.134);
      box(black,.357,.436,-.219,.029,.204,.032,.012,0,-.134);
      for(let j=0;j<3;j++)box(0x597594,.309,.309-j*.032,-.294,.104,.012,.012);
    },
    guardbody(){
      oval(navy,0,-.03,0,.717,.328,.521);
      const belt=new T.CylinderGeometry(.382,.361,.121,20);
      belt.scale(1,1,.842);add(belt,black,0,.061,.016);
      box(brass,0,.063,.34,.186,.114,.052,.018,2);
      box(black,0,.062,.372,.109,.068,.011);
      for(const s of [-1,1]){
        box(black,s*.307,.011,-.132,.178,.208,.19,.044);
        box(0x343758,s*.307,.044,-.215,.183,.101,.049,.02);
        oval(brass,s*.307,.028,-.239,.037,.037,.016);
      }
    },
    guardarm(){
      oval(blue,0,-.102,0,.31,.397,.325);
      disc(navy,0,-.216,0,.145,.074,0,0);
      disc(sky,0,-.242,0,.144,.026,0,0);
      limb(skin,-.267,.108,.085);
      for(const s of [-1,1])oval(brass,s*.151,-.091,.014,.022,.096,.092);
    },
    guardfore(){
      limb(skin,-.112,.112,.183);
      box(skin,0,-.305,.014,.243,.235,.248,.098);
      oval(skin,0,-.285,.117,.165,.107,.115);
    },
    guardleg(){limb(navy,-.156,.147,.257);},
    guardshin(){
      limb(navy,-.121,.133,.195);
      box(black,0,-.304,.068,.28,.193,.414,.081);
      box(0x474d6b,0,-.378,.072,.292,.065,.429,.026);
      box(0x25243a,0,-.402,.074,.279,.033,.413,.012);
      for(let j=0;j<4;j++)box(0x454c69,0,-.419,-.056+.084*j,.234,.015,.024);
    },
    dogBody(){
      oval(tan,0,0,-.022,.495,.531,.991,0,0,16);
      oval(fur,0,.082,-.079,.498,.435,.828,0,.04,16);
      oval(tan,0,.062,.294,.528,.616,.501,0,0,16);
      oval(bib,0,.006,.445,.395,.521,.298);
      oval(0xde1630,0,.214,.315,.592,.147,.522,0,.276,18);
      box(brass,0,.273,.079,.118,.067,.062,.017,2);
      for(const s of [-1,1])oval(brass,s*.278,.196,.283,.048,.055,.055);
    },
    dogHead(){
      oval(tan,0,.134,0,.531,.511,.527,0,0,18);
      oval(fur,0,.173,-.058,.505,.462,.481,0,0,18);
      for(const s of [-1,1]){
        const ear=[[s*-.111,0],[s*.028,.279],[s*.058,.261],[s*.101,.063],[s*.085,-.011]];
        plate(fur,s*.144,.252,-.105,ear,.092,0,0,.021);
        plate(0xf08775,s*.144,.287,.014,ear.map(([x,y])=>[x*.648,y*.708]),.008,0,0,.006);
        oval(honey,s*.153,.095,.092,.233,.252,.264,s*.325);
        oval(fur,s*.107,.182,.193,.174,.184,.133);
        eye(s*.108,.193,.254,.061);
        oval(honey,s*.115,.284,.195,.126,.046,.076,s*.2);
      }
      oval(fur,0,-.01,.252,.319,.281,.353);
      oval(0x1e0d22,0,-.07,.342,.258,.209,.209);
      oval(rose,0,-.147,.411,.156,.242,.075,0,-.365);
      for(const s of [-1,1])oval(honey,s*.083,.031,.352,.212,.164,.231);
      oval(black,0,.098,.454,.189,.121,.119);
      oval(0x686482,-.041,.132,.504,.056,.029,.018);
      disc(brass,0,-.198,.107,.069,.029,2);
    },
    dogLeg(){
      oval(tan,0,-.111,0,.198,.341,.222);
      limb(honey,-.284,.068,.205);
      oval(bib,0,-.413,.042,.165,.123,.228);
      for(const j of [-1,1])oval(bib,j*.031,-.422,.121,.074,.07,.085);
    },
    dogTail(){
      oval(tan,0,.042,-.133,.137,.147,.365,0,.357);
      oval(fur,0,.14,-.312,.118,.126,.242,0,.689);
      oval(bib,0,.231,-.412,.09,.098,.164,0,.82);
    }
  };
};
