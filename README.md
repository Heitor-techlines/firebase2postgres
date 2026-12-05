# Firebase2Postgres
[**Google**](https://google.com), one of the largest companies in the entire World, bought in 2014, [**Firebase, Inc.**](https://firebase.com). 
Firebase is a company of *BaaS* (Backend as a Service), which means that it offers many cloud solutions that would need a whole team of Backend and manage servers at platforms like **Azure**
, **AWS**, **OCI** or even **Google Cloud**. 

## It Services
The most popular Firebase Services are:
- **Cloud Firestore**: a whole NoSQL Database with collections, documents and fields. Every document has a limit of 1 Megabyte (a million bytes)
  and both on *Spark* and _Blaze_ 1 GiB of free storage(around 1,07 Gigabytes), 50k reads, 20k deletions and 20k writes per day on the database . It
  also has Rules that let you control who can read, create and update documents
- **Realtime Database**: NoSQL too, it uses WebSockets for almost instant atualizations. Also has Rules, and it works like an immense JSON tree.
  It does have a free tier of 1 Gigabyte, 10 GB of download and up to 100 simultaneous connections.
- **Authentication**: Firebase Auth allows users to create and log in accounts in many ways, such as Email/Password, [Apple](https://apple.com),
  [Facebook](https://facebook.com), [GitHub](https://github.com), [Google](https://google.com) itself and many others. The free tier allows up to
  50.000 accounts and 3.000 Daily Active Users (DAUs).
- **Storage**: Firebase Storage is for saving users uploaded media, with an URL that can be customized. It is no longer available on _Spark_,
  just on _Blaze_, but it has 5 GB of storage and 1 GB of Download/day for free
-  **Cloud Functions**: These are small pieces of code that run on Google's Servers. They can be your app's backend, a trigger waiting a webhook,
   etc. It needs the _Blaze_ plan too, but it has for free 2 million calls, 400k GB-seconds and 200k GHz-seconds of CPU time, and 5 GB of egress.

*Note: To check the exact prices, visit the [Firebase Website](https://firebase.google.com)


## The migration
As you could see, **Firebase** can become pretty expensive for big apps. So, **World Lines** made an open source library for anyone to migrate
from _Firebase_ to self-hosted solutions at [Google Cloud](https://cloud.google.com), [AWS](https://aws.amazon.com), [Azure](https://azure.microsoft.com),
[OCI](https://www.oracle.com/cloud) or even your own computer from the company. 
Firebase2Postgres is built in **TypeScript**, an upgraded version of **JavaScript** that has typing and other features, and planned for
**PostgreSQL** and **Better Auth**. It basically converts calls like 
```db.collection("posts").where("user_id", "==", "123").orderBy("created_at", "desc").limit(10)```
to
```SELECT * FROM "posts"
WHERE "user_id" = '123'
ORDER BY "created_at" DESC
LIMIT 10;```

and like

```
signInWithEmailAndPassword(auth, "me@example.com", "123456")
```
to

```fetch("/api/auth/sign-in/email", {
  method: "POST",
  body: JSON.stringify({
    email: "me@example.com",
    password: "123456"
  })
})```

## How to use
To use firebase2postgres, you need Node.js and NPM. You can run directly on the terminal ```npm install @worldlinesllc/firebase2postgres```
or add in your dependencies file "@worldlinesllc/firebase2postgres" and the version. 
You just need to change your line
```import { collection, getDocs } from firebase/firestore```
to
```import { collection, getDocs } from "@worldlinesllc/firebase2postgres"```
