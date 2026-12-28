import {defineSchema,defineTable} from "convex/server"
import {v} from "convex/values"
export default defineSchema({
 shipmentLots:defineTable({sale:v.id('sales'),lines:v.array(v.object({variant:v.string(),lots:v.array(v.string())})),revision:v.number()}).index('sale',['sale']),
 coaRequests:defineTable({sale:v.optional(v.id('sales')),email:v.string(),order:v.string(),lot:v.string(),product:v.string(),format:v.string(),variant:v.string(),done:v.boolean()}).index('status',['done']),
 coaLimits:defineTable({hits:v.array(v.object({network:v.string(),address:v.string(),at:v.number()}))}),
 savedBags:defineTable({ref:v.string(),email:v.string(),payload:v.string(),network:v.string()}).index('ref',['ref']).index('email',['email']).index('network',['network']),
 bagOptions:defineTable({settings:v.string()}),
 trafficSegments:defineTable({day:v.string(),segment:v.string(),stats:v.string()}).index("day",["day","segment"]),
 traffic:defineTable({day:v.string(),counts:v.string()}).index("day",["day"]),
 edits:defineTable({name:v.string(),value:v.string(),version:v.number()}).index("name",["name"]),
 pages:defineTable({path:v.string(),payload:v.string()}).index("by_path",["path"]),
 members:defineTable({email:v.string(),name:v.string(),password:v.string(),address:v.string()}).index("email",["email"]),
 sessions:defineTable({digest:v.string(),owner:v.string(),expires:v.number()}).index("token",["digest"]).index("owner",["owner"]),
 stock:defineTable({variant:v.string(),qty:v.number()}).index("variant",["variant"]),
 paymentAttempts:defineTable({ref:v.string(),provider:v.string(),id:v.string(),url:v.string(),total:v.number(),owner:v.string(),payload:v.string(),code:v.optional(v.string())}).index("ref",["ref"]).index("external",["provider","id"]),
 sales:defineTable({receipt:v.optional(v.object({provider:v.string(),transaction:v.string()})),updated:v.optional(v.number()),declaration:v.optional(v.string()),discount:v.optional(v.number()),code:v.string(),reference:v.string(),owner:v.string(),email:v.string(),name:v.string(),address:v.string(),delivery:v.string(),shipping:v.number(),total:v.number(),status:v.string(),items:v.array(v.object({path:v.string(),id:v.string(),label:v.string(),image:v.string(),name:v.string(),qty:v.number(),price:v.number()}))}).index("owner",["owner"]).index("reference",["reference"]).index("code",["code"])
})
