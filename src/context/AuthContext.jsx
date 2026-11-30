import { createContext,useContext,useEffect,useState,useCallback } from "react";
const AuthContext=createContext(null);

export async function authRequest(path,{method="GET",body,signal}={}){
  const response=await fetch(path,{method,signal,credentials:"same-origin",cache:"no-store",headers:{Accept:"application/json",...(body!==undefined?{"Content-Type":"application/json"}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  let result;
  try{result=await response.json();}catch{throw new Error("Máy chủ không trả về JSON hợp lệ.");}
  if(!response.ok||result?.ok!==true){
    const error=new Error(result?.error||"Không thể thực hiện yêu cầu.");
    error.status=response.status;
    throw error;
  }
  return result.data;
}
export function AuthProvider({children}){
  const [user,setUser]=useState(null);
  const [status,setStatus]=useState("loading");
  const [error,setError]=useState("");
  const [version,setVersion]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    setStatus("loading");setError("");
    authRequest("/api/auth",{signal:controller.signal}).then(data=>{
      if(active){setUser(data);setStatus("ready");}
    }).catch(err=>{
      if(active){setUser(null);setError(err.message);setStatus("error");}
    });
    return ()=>{active=false;controller.abort();};
  },[version]);
  const login=async(username,password)=>{
    const data=await authRequest("/api/auth?action=login",{method:"POST",body:{username,password}});
    setUser(data);setStatus("ready");setError("");
    return data;
  };
  const logout=async()=>{
    await authRequest("/api/auth?action=logout",{method:"POST",body:{}});
    setUser(null);setStatus("ready");setError("");
  };
  const refreshSession=useCallback(()=>{setUser(null);setStatus("loading");setVersion(v=>v+1);},[]);
  return <AuthContext.Provider value={{user,status,error,login,logout,refreshSession}}>{children}</AuthContext.Provider>;
}
export function useAuth(){
  const ctx=useContext(AuthContext);
  if(!ctx)throw new Error("AuthProvider is required");
  return ctx;
}
