# Mã file tiếng của một đoạn chữ (cyrb53), giống hàm khoa() trong app.js
D='0123456789abcdefghijklmnopqrstuvwxyz'
def khoa(s):
    M=0xffffffff; a,b=0xdeadbeef,0x41c6ce57
    u=s.encode('utf-16-le')
    for i in range(0,len(u),2):
        c=u[i]|u[i+1]<<8; a=(a^c)*2654435761&M; b=(b^c)*1597334677&M
    a=((a^a>>16)*2246822507&M)^((b^b>>13)*3266489909&M)
    b=((b^b>>16)*2246822507&M)^((a^a>>13)*3266489909&M)
    n=4294967296*(2097151&b)+a; r=''
    while n: n,k=divmod(n,36); r=D[k]+r
    return r or '0'
