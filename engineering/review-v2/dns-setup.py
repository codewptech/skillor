#!/usr/bin/env python3
"""Create only the two explicitly reserved review DNS names; never alter existing records."""
import os,sys,json,urllib.request,urllib.parse,ipaddress
ip=str(ipaddress.IPv4Address(sys.argv[1])); token=os.environ['REVIEW_CF_TOKEN']; base='https://api.cloudflare.com/client/v4'
def api(path,method='GET',body=None):
 r=urllib.request.Request(base+path,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},method=method,data=json.dumps(body).encode() if body else None)
 try:
  with urllib.request.urlopen(r,timeout=25) as x:d=json.load(x)
 except urllib.error.HTTPError as e: raise SystemExit(f'Cloudflare API {method} failed: {e.code}')
 if not d.get('success'): raise SystemExit('Cloudflare rejected review DNS operation')
 return d['result']
z=api('/zones?name=skillor.in&status=active')
if len(z)!=1:raise SystemExit('Expected exactly one active skillor.in zone')
zone=z[0]['id']; names=['review.skillor.in','*.review.skillor.in']; existing={}
for name in names:
 records=api('/zones/'+zone+'/dns_records?name='+urllib.parse.quote(name,safe=''))
 if records and (len(records)!=1 or records[0]['type']!='A' or records[0]['content']!=ip or records[0].get('proxied')):raise SystemExit('Existing conflicting record for '+name+'; refusing to modify')
 existing[name]=records
for name in names:
 if not existing[name]:api('/zones/'+zone+'/dns_records','POST',{'type':'A','name':name,'content':ip,'proxied':False,'ttl':120})
 print('Review DNS ready:',name)
