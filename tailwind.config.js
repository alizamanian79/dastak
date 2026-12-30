const v=n=>`var(--${n})`;
module.exports={content:['./app/**/*.tsx','./components/**/*.tsx'],theme:{extend:{colors:{teal:'rgb(69 198 192 / <alpha-value>)',surface:v('surface'),field:v('field'),ink:v('text'),muted:v('muted'),line:v('line'),accent:v('accent'),accenthover:v('accent-hover'),onaccent:v('on-accent'),danger:v('error')}}},plugins:[]};
