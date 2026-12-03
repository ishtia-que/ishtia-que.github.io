const team = 'team_xsgx7GKmPc0osRz62oVQpt58';
const project = 'prj_gH2RUxSzeBqM8bUsWjHjpDw2aWGj';
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (!['GET','POST'].includes(req.method)) return res.status(405).end();
  if (!req.headers.authorization?.startsWith('Bearer ')) return res.status(401).end();
  const auth = await fetch('https://qqacpxkrqdhbmfmdjcib.supabase.co/auth/v1/user', {headers:{Authorization:req.headers.authorization,apikey:'sb_publishable_4XT73VMwqKqLOVQMxseXSA_YnUikhAT'}});
  if (!auth.ok) return res.status(401).end();
  const user = await auth.json();
  if (!user.email_confirmed_at || user.email?.toLowerCase() !== 'zisandue@gmail.com') return res.status(403).end();
  if (!process.env.PORTFOLIO_DEPLOY_TOKEN) return res.status(503).json({error:'Set PORTFOLIO_DEPLOY_TOKEN in the Vercel project and redeploy to enable releases.'});
  const headers = {Authorization:'Bearer '+process.env.PORTFOLIO_DEPLOY_TOKEN,'Content-Type':'application/json'};
  if (req.method === 'GET') {
    const result = await fetch('https://api.vercel.com/v6/deployments?teamId='+team+'&projectId='+project+'&limit=10',{headers});
    if (!result.ok) return res.status(502).json({error:'Could not load deployment history.'});
    const {deployments} = await result.json();
    return res.json(deployments.map(({url,state,target,created})=>({url,state,target,created})));
  }
  const target = req.body?.target;
  if (!['preview','production'].includes(target)) return res.status(400).end();
  const body = {name:'ishtiaque-portfolio-preview',project,gitSource:{type:'github',repoId:1363634537,ref:'portfolio-production'},projectSettings:{framework:null,installCommand:'',buildCommand:'mkdir -p dist && cp portfolio.html dist/index.html && cp portfolio.html dist/ && cp -R tools assets dist/',outputDirectory:'dist'}};
  if(target==='production') body.target=target;
  const result=await fetch('https://api.vercel.com/v13/deployments?teamId='+team,{method:'POST',headers,body:JSON.stringify(body)});
  const data=await result.json();
  return res.status(result.ok?202:502).json(result.ok?{url:data.url,state:data.readyState}:{error:data.error?.message||'Deployment failed.'});
};
