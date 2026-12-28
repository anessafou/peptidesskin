import {mutationGeneric as mutation,queryGeneric as query} from "convex/server"
import {v} from "convex/values"
function guard(key){if(!process.env.PS_PREVIEW_KEY||key!==process.env.PS_PREVIEW_KEY)throw Error("Access denied")}
export const page=query({args:{path:v.string(),key:v.string()},handler:async(ctx,{path,key})=>{
 guard(key)
 return (await ctx.db.query("pages").withIndex("by_path",q=>q.eq("path",path)).unique())?.payload??null
}})
export const seed=mutation({args:{key:v.string(),rows:v.array(v.object({path:v.string(),payload:v.string()}))},handler:async(ctx,{key,rows})=>{
 guard(key)
 if(rows.length>25)throw Error("Batch too large")
 for(const row of rows){
  if(!row.path.startsWith("/")||JSON.parse(row.payload).path!==row.path)throw Error("Invalid page")
  const prev=await ctx.db.query("pages").withIndex("by_path",q=>q.eq("path",row.path)).unique()
  if(!prev)await ctx.db.insert("pages",row)
  else if(prev.payload!==row.payload)throw Error("Existing page differs")
 }
 return rows.length
}})
